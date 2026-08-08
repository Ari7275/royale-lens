import type { ApiCardRef } from "../types/api.js";
import { resolveCardPlayMode, type CardPlayMode } from "./card-mode.js";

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

/** Exact 8-card identity (levels ignored). Sorted names joined by " | ". */
export function deckKey(cards: ApiCardRef[] | undefined): string {
  return normalizeDeckCards(cards).join(" | ");
}

/**
 * Deck identity including tower troop. Preferred for dashboard deck analytics.
 * Format: `<sorted cards> || <tower troop|none>`
 */
export function deckIdentityKey(
  cards: ApiCardRef[] | undefined,
  supportCards?: ApiCardRef[] | undefined,
): string {
  const base = deckKey(cards);
  if (!base) return "";
  const troop = supportCards?.[0] ? cardLabel(supportCards[0]) : "none";
  return `${base} || ${troop}`;
}

/** Captures which cards were played as Evo/Hero (order-independent). */
export function deploymentKey(cards: ApiCardRef[] | undefined): string {
  if (!cards?.length) return "";
  const modes = cards
    .map((card) => {
      const mode = resolveCardPlayMode(card);
      if (mode === "normal") return null;
      return `${cardLabel(card)}:${mode}`;
    })
    .filter((entry): entry is string => entry != null)
    .sort((a, b) => a.localeCompare(b));
  return modes.join(",");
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

export type NormalizedDeckCard = {
  id: number | null;
  name: string;
  elixirCost: number | null;
  rarity: string | null;
  mode: CardPlayMode;
  imageUrl: string | null;
};

export function normalizeDeckCardList(cards: ApiCardRef[] | undefined): NormalizedDeckCard[] {
  if (!cards?.length) return [];
  return cards.map((card) => {
    const mode = resolveCardPlayMode(card);
    const urls = card.iconUrls ?? {};
    let imageUrl: string | null = null;
    if (mode === "evo" && typeof urls.evolutionMedium === "string") imageUrl = urls.evolutionMedium;
    else if (mode === "hero" && typeof urls.heroMedium === "string") imageUrl = urls.heroMedium;
    else if (typeof urls.medium === "string") imageUrl = urls.medium;

    return {
      id: typeof card.id === "number" ? card.id : null,
      name: cardLabel(card),
      elixirCost: typeof card.elixirCost === "number" ? card.elixirCost : null,
      rarity: typeof card.rarity === "string" ? card.rarity : null,
      mode,
      imageUrl,
    };
  });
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
