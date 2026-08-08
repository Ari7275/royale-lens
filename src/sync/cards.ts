import type { ClashRoyaleClient } from "../api/client.js";
import { fetchCards } from "../api/endpoints.js";
import { loadCardsFile, upsertCardCatalog } from "../db/repos/cards.js";
import { finishSyncRun, startSyncRun } from "../db/repos/sync-runs.js";
import type { CardsFile } from "../types/storage.js";

export async function syncCards(
  client: ClashRoyaleClient,
  options?: { syncRunId?: string },
): Promise<CardsFile> {
  const syncRunId = options?.syncRunId ?? (await startSyncRun("cards"));
  const ownsRun = !options?.syncRunId;

  try {
    console.log("Fetching card catalog...");
    const raw = await fetchCards(client);
    const { count } = await upsertCardCatalog(raw);
    const file = await loadCardsFile();
    if (!file) throw new Error("Card catalog upsert succeeded but load returned empty");

    console.log(
      `Saved cards (${raw.items.length} + ${raw.supportItems.length} support, ${count} rows) → PostgreSQL`,
    );
    if (ownsRun) {
      await finishSyncRun(syncRunId, {
        status: "success",
        stats: {
          items: raw.items.length,
          supportItems: raw.supportItems.length,
          upserted: count,
        },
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
