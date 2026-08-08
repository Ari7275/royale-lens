import type { ClashRoyaleClient } from "../api/client.js";
import { fetchPlayer } from "../api/endpoints.js";
import type { AppConfig } from "../config.js";
import type { PlayerFile } from "../types/storage.js";
import { writeJsonFile } from "../utils/json-store.js";
import { DATA_FILES } from "../utils/paths.js";
import { buildPlayerSummary } from "../utils/player-summary.js";

export async function syncPlayer(
  client: ClashRoyaleClient,
  config: AppConfig,
): Promise<PlayerFile> {
  console.log(`Fetching player ${config.CR_PLAYER_TAG}...`);
  const player = await fetchPlayer(client, config.CR_PLAYER_TAG);
  const file: PlayerFile = {
    updatedAt: new Date().toISOString(),
    playerTag: player.tag,
    raw: player,
    summary: buildPlayerSummary(player),
  };
  await writeJsonFile(DATA_FILES.player, file);
  console.log(`Saved player profile → ${DATA_FILES.player}`);
  return file;
}
