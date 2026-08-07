import type { ClashRoyaleClient } from "../api/client.js";
import { fetchCards } from "../api/endpoints.js";
import type { CardsFile } from "../types/storage.js";
import { writeJsonFile } from "../utils/json-store.js";
import { DATA_FILES } from "../utils/paths.js";

export async function syncCards(client: ClashRoyaleClient): Promise<CardsFile> {
  console.log("Fetching card catalog...");
  const cards = await fetchCards(client);

  const file: CardsFile = {
    updatedAt: new Date().toISOString(),
    raw: cards,
  };

  await writeJsonFile(DATA_FILES.cards, file);
  console.log(
    `Saved ${cards.items.length} cards + ${cards.supportItems.length} support items → ${DATA_FILES.cards}`,
  );
  return file;
}
