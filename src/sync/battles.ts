import type { ClashRoyaleClient } from "../api/client.js";
import { fetchBattleLog } from "../api/endpoints.js";
import type { AppConfig } from "../config.js";
import type { BattlesFile, StoredBattle } from "../types/storage.js";
import { createBattleId } from "../utils/battle-id.js";
import { parseApiDate, toIso } from "../utils/dates.js";
import { readJsonFile, writeJsonFile } from "../utils/json-store.js";
import { DATA_FILES } from "../utils/paths.js";

export async function syncBattles(
  client: ClashRoyaleClient,
  config: AppConfig,
): Promise<BattlesFile> {
  console.log(`Fetching battle log for ${config.CR_PLAYER_TAG}...`);
  const latest = await fetchBattleLog(client, config.CR_PLAYER_TAG);

  const existing = (await readJsonFile<BattlesFile>(DATA_FILES.battles)) ?? {
    playerTag: config.CR_PLAYER_TAG,
    updatedAt: new Date(0).toISOString(),
    battleCount: 0,
    battles: [],
  };

  const byId = new Map<string, StoredBattle>();
  for (const battle of existing.battles) {
    byId.set(battle.id, battle);
  }

  const now = new Date().toISOString();
  let added = 0;

  for (const raw of latest) {
    const id = createBattleId(raw);
    if (byId.has(id)) {
      continue;
    }
    const battleTimeIso = toIso(parseApiDate(raw.battleTime));
    byId.set(id, {
      id,
      battleTime: raw.battleTime,
      battleTimeIso,
      firstSeenAt: now,
      raw,
    });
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
    `Battle store: +${added} new, ${battles.length} total (API returned ${latest.length}) → ${DATA_FILES.battles}`,
  );
  return file;
}
