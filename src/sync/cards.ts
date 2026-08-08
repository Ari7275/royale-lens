import type { ClashRoyaleClient } from "../api/client.js";
import { fetchCards } from "../api/endpoints.js";
import type { CardsFile } from "../types/storage.js";
import { writeJsonFile } from "../utils/json-store.js";
import { DATA_FILES } from "../utils/paths.js";

function buildCardIndex(raw: CardsFile["raw"]): CardsFile["index"] {
  const byId: CardsFile["index"]["byId"] = {};
  const byName: CardsFile["index"]["byName"] = {};

  for (const card of [...raw.items, ...raw.supportItems]) {
    const name = typeof card.name === "string" ? card.name : null;
    const id = typeof card.id === "number" ? card.id : null;
    const iconUrls =
      card.iconUrls && typeof card.iconUrls === "object"
        ? (card.iconUrls as Record<string, string>)
        : {};
    const imageUrl = typeof iconUrls.medium === "string" ? iconUrls.medium : null;
    const elixirCost = typeof card.elixirCost === "number" ? card.elixirCost : null;
    const rarity = typeof card.rarity === "string" ? card.rarity : null;

    if (id != null) {
      byId[String(id)] = {
        name: name ?? `Card#${id}`,
        imageUrl,
        elixirCost,
        rarity,
      };
    }
    if (name) {
      byName[name] = { id, imageUrl, elixirCost, rarity };
    }
  }

  return { byId, byName };
}

export async function syncCards(client: ClashRoyaleClient): Promise<CardsFile> {
  console.log("Fetching card catalog...");
  const raw = await fetchCards(client);
  const file: CardsFile = {
    updatedAt: new Date().toISOString(),
    raw,
    index: buildCardIndex(raw),
  };
  await writeJsonFile(DATA_FILES.cards, file);
  console.log(
    `Saved cards (${raw.items.length} + ${raw.supportItems.length} support) → ${DATA_FILES.cards}`,
  );
  return file;
}
