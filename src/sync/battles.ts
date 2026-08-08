import type { ClashRoyaleClient } from "../api/client.js";
import { fetchBattleLog } from "../api/endpoints.js";
import type { AppConfig } from "../config.js";
import type { BattlesFile, StoredBattle } from "../types/storage.js";
import { createBattleId } from "../utils/battle-id.js";
import { normalizeBattle } from "../utils/battle-normalize.js";
import { parseApiDate, toIso } from "../utils/dates.js";
import { readJsonFile, writeJsonFile } from "../utils/json-store.js";
import { DATA_FILES } from "../utils/paths.js";

function toStoredBattle(
  battle: Parameters<typeof normalizeBattle>[0],
  firstSeenAt: string,
): StoredBattle {
  const battleTimeIso = toIso(parseApiDate(battle.battleTime));
  const id = createBattleId(battle);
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

export async function syncBattles(
  client: ClashRoyaleClient,
  config: AppConfig,
): Promise<BattlesFile> {
  console.log(`Fetching battle log for ${config.CR_PLAYER_TAG}...`);
  const remote = await fetchBattleLog(client, config.CR_PLAYER_TAG);
  const existing = await readJsonFile<BattlesFile>(DATA_FILES.battles);
  const byId = new Map<string, StoredBattle>();

  if (existing?.battles?.length) {
    for (const battle of rehydrateBattles(existing).battles) {
      byId.set(battle.id, battle);
    }
  }

  const now = new Date().toISOString();
  let added = 0;
  for (const battle of remote) {
    const id = createBattleId(battle);
    if (byId.has(id)) {
      // Refresh normalized view from latest raw shape if already stored.
      const prev = byId.get(id)!;
      byId.set(id, {
        ...prev,
        raw: battle,
        normalized: normalizeBattle(battle, {
          id: prev.id,
          battleTimeIso: prev.battleTimeIso,
        }),
      });
      continue;
    }
    byId.set(id, toStoredBattle(battle, now));
    added += 1;
  }

  const battles = [...byId.values()].sort((a, b) =>
    a.battleTimeIso < b.battleTimeIso ? 1 : a.battleTimeIso > b.battleTimeIso ? -1 : 0,
  );

  const file: BattlesFile = {
    playerTag: config.CR_PLAYER_TAG,
    updatedAt: now,
    battleCount: battles.length,
    battles,
  };

  await writeJsonFile(DATA_FILES.battles, file);
  console.log(
    `Saved battles (added ${added}, total ${battles.length}) → ${DATA_FILES.battles}`,
  );
  return file;
}
