import type { ClashRoyaleClient } from "../api/client.js";
import { fetchBattleLog } from "../api/endpoints.js";
import type { AppConfig } from "../config.js";
import type { Player } from "../types/api.js";
import { loadBattlesFile, upsertBattles } from "../db/repos/battles.js";
import { getPlayerByTag, upsertPlayer } from "../db/repos/players.js";
import { finishSyncRun, startSyncRun } from "../db/repos/sync-runs.js";
import type { BattlesFile, StoredBattle } from "../types/storage.js";
import { createBattleId } from "../utils/battle-id.js";
import { normalizeBattle } from "../utils/battle-normalize.js";
import { parseApiDate, toIso } from "../utils/dates.js";
import { buildPlayerSummary } from "../utils/player-summary.js";

function toStoredBattle(
  battle: Parameters<typeof normalizeBattle>[0],
  firstSeenAt: string,
): StoredBattle {
  const battleTimeIso = toIso(parseApiDate(battle.battleTime));
  const id = createBattleId(battle); // deterministic stable dedupe key
  return {
    id,
    battleTime: battle.battleTime,
    battleTimeIso,
    firstSeenAt,
    raw: battle,
    normalized: normalizeBattle(battle, { id, battleTimeIso }),
  };
}

/** Re-normalize all battles from raw (safe after analytics/schema upgrades). */
export function rehydrateBattles(file: BattlesFile): BattlesFile {
  return {
    ...file,
    battles: file.battles.map((stored) => ({
      ...stored,
      normalized:
        stored.normalized ??
        normalizeBattle(stored.raw, {
          id: stored.id,
          battleTimeIso: stored.battleTimeIso,
        }),
    })),
  };
}

async function ensurePlayerId(config: AppConfig): Promise<string> {
  const existing = await getPlayerByTag(config.CR_PLAYER_TAG);
  if (existing) return existing.id;

  const stubRaw = { tag: config.CR_PLAYER_TAG } as Player;
  const { playerId } = await upsertPlayer(
    {
      updatedAt: new Date().toISOString(),
      playerTag: config.CR_PLAYER_TAG,
      raw: stubRaw,
      summary: buildPlayerSummary(stubRaw),
    },
    { markPrimary: true },
  );
  return playerId;
}

export async function syncBattles(
  client: ClashRoyaleClient,
  config: AppConfig,
  options?: { syncRunId?: string },
): Promise<BattlesFile> {
  const syncRunId = options?.syncRunId ?? (await startSyncRun("battles", config.CR_PLAYER_TAG));
  const ownsRun = !options?.syncRunId;

  try {
    console.log(`Fetching battle log for ${config.CR_PLAYER_TAG}...`);
    const remote = await fetchBattleLog(client, config.CR_PLAYER_TAG);
    const playerId = await ensurePlayerId(config);

    const now = new Date().toISOString();
    const incoming: StoredBattle[] = remote.map((battle) => toStoredBattle(battle, now));

    const { added, refreshed, total } = await upsertBattles(playerId, incoming);
    const file = await loadBattlesFile(playerId, config.CR_PLAYER_TAG);

    console.log(
      `Saved battles (added ${added}, refreshed ${refreshed}, total ${total}) → PostgreSQL`,
    );
    if (ownsRun) {
      await finishSyncRun(syncRunId, {
        status: "success",
        stats: { added, refreshed, total },
      });
    }
    return file;
  } catch (error) {
    if (ownsRun) {
      await finishSyncRun(syncRunId, {
        status: "error",
        errorMessage: error instanceof Error ? error.message : String(error),
      });
    }
    throw error;
  }
}
