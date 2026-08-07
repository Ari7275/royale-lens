import { inferArchetype, normalizeDeckCards } from "../utils/deck.js";
import type { MetaDerived, SampledMetaPlayer } from "../types/storage.js";

export function deriveMetaStats(
  sampledPlayers: SampledMetaPlayer[],
  sampleSizeRequested: number,
): MetaDerived {
  const sampleSizeFetched = sampledPlayers.length;
  const cardCounts = new Map<string, number>();
  const deckCounts = new Map<string, { cards: string[]; count: number; archetype: string | null }>();
  const archetypeCounts = new Map<string, number>();

  for (const player of sampledPlayers) {
    const cards = normalizeDeckCards(player.currentDeck);
    for (const name of cards) {
      cardCounts.set(name, (cardCounts.get(name) ?? 0) + 1);
    }

    if (cards.length > 0) {
      const key = cards.join(" | ");
      const archetype = inferArchetype(cards);
      const existing = deckCounts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        deckCounts.set(key, { cards, count: 1, archetype });
      }
      if (archetype) {
        archetypeCounts.set(archetype, (archetypeCounts.get(archetype) ?? 0) + 1);
      }
    }
  }

  const rate = (count: number) =>
    sampleSizeFetched === 0 ? 0 : Number((count / sampleSizeFetched).toFixed(4));

  const commonlyUsedCards = [...cardCounts.entries()]
    .map(([name, count]) => ({ name, count, usageRate: rate(count) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const commonlyUsedDecks = [...deckCounts.entries()]
    .map(([key, value]) => ({
      deckKey: key,
      cards: value.cards,
      count: value.count,
      usageRate: rate(value.count),
      archetypeCandidate: value.archetype,
    }))
    .sort((a, b) => b.count - a.count || a.deckKey.localeCompare(b.deckKey));

  const archetypeCandidates = [...archetypeCounts.entries()]
    .map(([archetype, count]) => ({
      archetype,
      count,
      usageRate: rate(count),
    }))
    .sort((a, b) => b.count - a.count || a.archetype.localeCompare(b.archetype));

  return {
    sampleSizeRequested,
    sampleSizeFetched,
    commonlyUsedCards,
    commonlyUsedDecks,
    archetypeCandidates,
    cardUsageAmongSample: commonlyUsedCards,
  };
}
