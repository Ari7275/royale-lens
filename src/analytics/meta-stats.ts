import {
  averageElixir,
  deckIdentityKey,
  deckKey,
  inferArchetype,
  normalizeDeckCards,
} from "../utils/deck.js";
import type { MetaDerived, SampledMetaPlayer } from "../types/storage.js";

export function deriveMetaStats(
  sampledPlayers: SampledMetaPlayer[],
  sampleSizeRequested: number,
): MetaDerived {
  const sampleSizeFetched = sampledPlayers.length;
  const cardCounts = new Map<string, number>();
  const troopCounts = new Map<string, number>();
  const deckCounts = new Map<
    string,
    {
      deckKey: string;
      cards: string[];
      towerTroop: string | null;
      count: number;
      archetype: string | null;
    }
  >();
  const archetypeCounts = new Map<string, number>();

  for (const player of sampledPlayers) {
    const cards = normalizeDeckCards(player.currentDeck);
    const troop = player.currentDeckSupportCards?.[0]?.name ?? null;
    const identity = player.deckIdentityKey || deckIdentityKey(player.currentDeck, player.currentDeckSupportCards);
    const key = player.deckKey || deckKey(player.currentDeck);
    const archetype = player.archetype ?? inferArchetype(cards);

    for (const name of cards) {
      cardCounts.set(name, (cardCounts.get(name) ?? 0) + 1);
    }
    if (troop) {
      troopCounts.set(troop, (troopCounts.get(troop) ?? 0) + 1);
    }

    if (identity) {
      const existing = deckCounts.get(identity);
      if (existing) {
        existing.count += 1;
      } else {
        deckCounts.set(identity, {
          deckKey: key,
          cards,
          towerTroop: troop,
          count: 1,
          archetype,
        });
      }
    }

    if (archetype) {
      archetypeCounts.set(archetype, (archetypeCounts.get(archetype) ?? 0) + 1);
    }
  }

  const rate = (count: number) =>
    sampleSizeFetched === 0 ? 0 : Number((count / sampleSizeFetched).toFixed(4));

  const commonlyUsedCards = [...cardCounts.entries()]
    .map(([name, count]) => ({ name, count, usageRate: rate(count) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const commonlyUsedDecks = [...deckCounts.entries()]
    .map(([identity, value]) => ({
      deckKey: value.deckKey,
      deckIdentityKey: identity,
      cards: value.cards,
      towerTroop: value.towerTroop,
      count: value.count,
      usageRate: rate(value.count),
      archetypeCandidate: value.archetype,
    }))
    .sort((a, b) => b.count - a.count || a.deckIdentityKey.localeCompare(b.deckIdentityKey));

  const commonlyUsedTowerTroops = [...troopCounts.entries()]
    .map(([name, count]) => ({ name, count, usageRate: rate(count) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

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
    commonlyUsedTowerTroops,
    archetypeCandidates,
    cardUsageAmongSample: commonlyUsedCards,
  };
}

export function enrichSampledPlayer(
  base: Omit<SampledMetaPlayer, "deckKey" | "deckIdentityKey" | "archetype" | "averageElixir"> & {
    currentDeck: SampledMetaPlayer["currentDeck"];
    currentDeckSupportCards: SampledMetaPlayer["currentDeckSupportCards"];
  },
): SampledMetaPlayer {
  const cards = normalizeDeckCards(base.currentDeck);
  return {
    ...base,
    deckKey: deckKey(base.currentDeck),
    deckIdentityKey: deckIdentityKey(base.currentDeck, base.currentDeckSupportCards),
    archetype: inferArchetype(cards),
    averageElixir: averageElixir(base.currentDeck),
  };
}
