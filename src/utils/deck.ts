import type { ApiCardRef } from "../types/api.js";

export function cardLabel(card: ApiCardRef): string {
  return card.name ?? (card.id != null ? `Card#${card.id}` : "Unknown card");
}

export function normalizeDeckCards(cards: ApiCardRef[] | undefined): string[] {
  if (!cards?.length) {
    return [];
  }
  return [...cards]
    .map((card) => cardLabel(card))
    .sort((a, b) => a.localeCompare(b));
}

export function deckKey(cards: ApiCardRef[] | undefined): string {
  return normalizeDeckCards(cards).join(" | ");
}

export function averageElixir(cards: ApiCardRef[] | undefined): number | null {
  if (!cards?.length) {
    return null;
  }
  const costs = cards
    .map((card) => card.elixirCost)
    .filter((cost): cost is number => typeof cost === "number");
  if (costs.length === 0) {
    return null;
  }
  return Number((costs.reduce((sum, cost) => sum + cost, 0) / costs.length).toFixed(2));
}

/** Conservative archetype inference from card names only. */
export function inferArchetype(cardNames: string[]): string | null {
  const set = new Set(cardNames.map((name) => name.toLowerCase()));
  const has = (...names: string[]) => names.some((name) => set.has(name.toLowerCase()));

  const winConditions: Array<{ label: string; cards: string[] }> = [
    { label: "Hog Cycle", cards: ["Hog Rider"] },
    { label: "Royal Giant", cards: ["Royal Giant"] },
    { label: "Golem Beatdown", cards: ["Golem"] },
    { label: "Giant Beatdown", cards: ["Giant"] },
    { label: "Lava Hound", cards: ["Lava Hound"] },
    { label: "Balloon", cards: ["Balloon"] },
    { label: "Graveyard", cards: ["Graveyard"] },
    { label: "Goblin Barrel / Bait", cards: ["Goblin Barrel"] },
    { label: "X-Bow Siege", cards: ["X-Bow"] },
    { label: "Mortar Siege", cards: ["Mortar"] },
    { label: "Three Musketeers", cards: ["Three Musketeers"] },
    { label: "Elixir Golem", cards: ["Elixir Golem"] },
    { label: "Electro Giant", cards: ["Electro Giant"] },
    { label: "Goblin Giant", cards: ["Goblin Giant"] },
    { label: "Ram Rider", cards: ["Ram Rider"] },
    { label: "Battle Ram Bridge Spam", cards: ["Battle Ram"] },
    { label: "Royal Hogs", cards: ["Royal Hogs"] },
    { label: "Miner Control", cards: ["Miner"] },
    { label: "Wall Breakers", cards: ["Wall Breakers"] },
    { label: "Skeleton Barrel", cards: ["Skeleton Barrel"] },
    { label: "Goblin Drill", cards: ["Goblin Drill"] },
  ];

  const matches = winConditions.filter((entry) => has(...entry.cards));
  if (matches.length === 1) {
    return matches[0]!.label;
  }
  if (matches.length > 1) {
    return `Mixed (${matches.map((m) => m.label).join(" + ")})`;
  }

  return null;
}
