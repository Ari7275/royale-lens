import type { ApiCardRef } from "../types/api.js";

/** Played-as / deployed mode encoded by API `evolutionLevel` on deck & battle cards. */
export type CardPlayMode = "normal" | "evo" | "hero";

/**
 * Interpret evolutionLevel for deck/battle arrays (deployment / played-as).
 * Ownership arrays (`player.cards`) can also use 3 = Evo+Hero unlocked.
 */
export function resolveCardPlayMode(card: ApiCardRef): CardPlayMode {
  if (card.evolutionLevel === 1) return "evo";
  if (card.evolutionLevel === 2) return "hero";
  return "normal";
}

export function playModeLabel(mode: CardPlayMode): string | null {
  if (mode === "evo") return "Evo";
  if (mode === "hero") return "Hero";
  return null;
}

export function cardImageUrl(card: ApiCardRef, preferMode?: CardPlayMode): string | null {
  const urls = card.iconUrls ?? {};
  const mode = preferMode ?? resolveCardPlayMode(card);
  if (mode === "evo" && typeof urls.evolutionMedium === "string") return urls.evolutionMedium;
  if (mode === "hero" && typeof urls.heroMedium === "string") return urls.heroMedium;
  if (typeof urls.medium === "string") return urls.medium;
  return null;
}
