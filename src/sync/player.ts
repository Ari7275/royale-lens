import type { ClashRoyaleClient } from "../api/client";
import { fetchPlayer } from "../api/endpoints";
import type { AppConfig } from "../config";
import { upsertPlayer } from "../db/repos/players";
import { finishSyncRun, startSyncRun } from "../db/repos/sync-runs";
import type { PlayerFile } from "../types/storage";
import { buildPlayerSummary } from "../utils/player-summary";

export async function syncPlayer(
  client: ClashRoyaleClient,
  config: AppConfig,
  options?: { syncRunId?: string },
): Promise<PlayerFile> {
  const syncRunId = options?.syncRunId ?? (await startSyncRun("player", config.CR_PLAYER_TAG));
  const ownsRun = !options?.syncRunId;

  try {
    console.log(`Fetching player ${config.CR_PLAYER_TAG}...`);
    const player = await fetchPlayer(client, config.CR_PLAYER_TAG);
    const file: PlayerFile = {
      updatedAt: new Date().toISOString(),
      playerTag: player.tag,
      raw: player,
      summary: buildPlayerSummary(player),
    };
    const { playerId } = await upsertPlayer(file, { syncRunId, markPrimary: true });
    console.log(`Saved player profile → PostgreSQL (${playerId})`);
    if (ownsRun) {
      await finishSyncRun(syncRunId, { status: "success", stats: { playerId } });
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
