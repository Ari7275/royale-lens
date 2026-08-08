import type { BattlesFile, PerformanceTally, PersonalAnalytics } from "../types/storage.js";
import { normalizeBattle } from "../utils/battle-normalize.js";
import { formatCoveragePeriod } from "../utils/dates.js";
import { resolveBattleOutcome, type BattleOutcome } from "../utils/outcome.js";

const RECENT_WINDOW = 25;
const ROLLING_WINDOW = 10;

type MutableTally = {
  games: number;
  wins: number;
  losses: number;
  draws: number;
  unknownOutcomes: number;
};

function emptyTally(): MutableTally {
  return { games: 0, wins: 0, losses: 0, draws: 0, unknownOutcomes: 0 };
}

function applyOutcome(tally: MutableTally, outcome: BattleOutcome): void {
  tally.games += 1;
  if (outcome === "win") tally.wins += 1;
  else if (outcome === "loss") tally.losses += 1;
  else if (outcome === "draw") tally.draws += 1;
  else tally.unknownOutcomes += 1;
}

function winRate(tally: Pick<MutableTally, "wins" | "losses" | "draws">): number | null {
  const decided = tally.wins + tally.losses + tally.draws;
  if (decided === 0) return null;
  return Number((tally.wins / decided).toFixed(4));
}

function toPerformance(tally: MutableTally): PerformanceTally {
  return { ...tally, winRate: winRate(tally) };
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function average(values: number[]): number | null {
  if (!values.length) return null;
  return Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2));
}

function deriveStreak(
  outcomesNewestFirst: BattleOutcome[],
): PersonalAnalytics["streak"]["current"] {
  const first = outcomesNewestFirst.find((o) => o === "win" || o === "loss");
  if (!first) return { kind: "none", length: 0 };
  let length = 0;
  for (const outcome of outcomesNewestFirst) {
    if (outcome !== first) break;
    length += 1;
  }
  return { kind: first, length };
}

export function buildPersonalAnalytics(
  battlesFile: BattlesFile,
  options?: { apiCurrentWinLoseStreak?: number | null },
): PersonalAnalytics {
  const battles = [...battlesFile.battles]
    .map((stored) => ({
      ...stored,
      normalized:
        stored.normalized ??
        normalizeBattle(stored.raw, {
          id: stored.id,
          battleTimeIso: stored.battleTimeIso,
        }),
    }))
    .sort((a, b) =>
      a.battleTimeIso < b.battleTimeIso ? -1 : a.battleTimeIso > b.battleTimeIso ? 1 : 0,
    );

  const overall = emptyTally();
  const competitive = emptyTally();
  const byType = new Map<string, MutableTally>();
  const byMode = new Map<string, MutableTally>();
  const byDeck = new Map<
    string,
    MutableTally & {
      deckKey: string;
      cards: string[];
      towerTroop: string | null;
      archetype: string | null;
      averageElixir: number | null;
      firstSeen: string;
      lastSeen: string;
    }
  >();
  const vsCard = new Map<string, MutableTally>();
  const vsDeck = new Map<
    string,
    MutableTally & {
      deckKey: string;
      cards: string[];
      towerTroop: string | null;
      archetype: string | null;
    }
  >();
  const vsArchetype = new Map<string, MutableTally>();
  const opponentCardAppearances = new Map<string, number>();
  const myCrownCounts: Record<string, number> = {};
  const oppCrownCounts: Record<string, number> = {};
  const elixirOverall: number[] = [];
  const elixirWins: number[] = [];
  const elixirLosses: number[] = [];
  const daily = new Map<string, MutableTally>();
  const trophyProgression: PersonalAnalytics["trophyProgression"] = [];
  const rankedRatingDeltas: PersonalAnalytics["rankedRatingDeltas"] = [];
  const deckUsageOverTime: PersonalAnalytics["deckUsageOverTime"] = [];
  const rollingWinRate: PersonalAnalytics["rollingWinRate"] = [];

  let previousDeckIdentity: string | null = null;

  for (const stored of battles) {
    const n = stored.normalized;
    const outcome = n.outcome ?? resolveBattleOutcome(stored.raw);
    applyOutcome(overall, outcome);

    if (n.isCompetitive) applyOutcome(competitive, outcome);

    const typeTally = byType.get(n.type) ?? emptyTally();
    applyOutcome(typeTally, outcome);
    byType.set(n.type, typeTally);

    const modeName = n.gameMode ?? n.type ?? "unknown";
    const modeTally = byMode.get(modeName) ?? emptyTally();
    applyOutcome(modeTally, outcome);
    byMode.set(modeName, modeTally);

    const day = dayKey(stored.battleTimeIso);
    const dayTally = daily.get(day) ?? emptyTally();
    applyOutcome(dayTally, outcome);
    daily.set(day, dayTally);

    if (typeof n.me.crowns === "number") {
      const key = String(n.me.crowns);
      myCrownCounts[key] = (myCrownCounts[key] ?? 0) + 1;
    }
    if (typeof n.opponent.crowns === "number") {
      const key = String(n.opponent.crowns);
      oppCrownCounts[key] = (oppCrownCounts[key] ?? 0) + 1;
    }

    if (typeof n.me.elixirLeaked === "number") {
      elixirOverall.push(n.me.elixirLeaked);
      if (outcome === "win") elixirWins.push(n.me.elixirLeaked);
      if (outcome === "loss") elixirLosses.push(n.me.elixirLeaked);
    }

    const identity = n.me.deckIdentityKey || n.me.deckKey;
    if (identity) {
      const existing = byDeck.get(identity);
      if (existing) {
        applyOutcome(existing, outcome);
        existing.lastSeen = stored.battleTimeIso;
      } else {
        const tally = emptyTally();
        applyOutcome(tally, outcome);
        byDeck.set(identity, {
          ...tally,
          deckKey: n.me.deckKey,
          cards: n.me.cardNames,
          towerTroop: n.me.towerTroop,
          archetype: n.me.archetype,
          averageElixir: n.me.averageElixir,
          firstSeen: stored.battleTimeIso,
          lastSeen: stored.battleTimeIso,
        });
      }

      deckUsageOverTime.push({
        battleTime: stored.battleTimeIso,
        deckIdentityKey: identity,
        cards: n.me.cardNames,
        changedFromPrevious: previousDeckIdentity != null && previousDeckIdentity !== identity,
      });
      previousDeckIdentity = identity;
    }

    for (const card of n.opponent.cardNames) {
      opponentCardAppearances.set(card, (opponentCardAppearances.get(card) ?? 0) + 1);
      const tally = vsCard.get(card) ?? emptyTally();
      applyOutcome(tally, outcome);
      vsCard.set(card, tally);
    }

    const oppIdentity = n.opponent.deckIdentityKey || n.opponent.deckKey;
    if (oppIdentity) {
      const existing = vsDeck.get(oppIdentity);
      if (existing) {
        applyOutcome(existing, outcome);
      } else {
        const tally = emptyTally();
        applyOutcome(tally, outcome);
        vsDeck.set(oppIdentity, {
          ...tally,
          deckKey: n.opponent.deckKey,
          cards: n.opponent.cardNames,
          towerTroop: n.opponent.towerTroop,
          archetype: n.opponent.archetype,
        });
      }
    }

    if (n.opponent.archetype) {
      const tally = vsArchetype.get(n.opponent.archetype) ?? emptyTally();
      applyOutcome(tally, outcome);
      vsArchetype.set(n.opponent.archetype, tally);
    }

    if (typeof n.me.startingTrophies === "number") {
      trophyProgression.push({
        battleTime: stored.battleTimeIso,
        startingTrophies: n.me.startingTrophies,
        trophyChange: n.me.trophyChange,
        endingTrophies:
          n.me.trophyChange == null ? null : n.me.startingTrophies + n.me.trophyChange,
        gameMode: modeName,
      });
    }

    if (n.type === "pathOfLegend" && typeof n.me.trophyChange === "number") {
      rankedRatingDeltas.push({
        battleTime: stored.battleTimeIso,
        trophyChange: n.me.trophyChange,
        leagueNumber: n.leagueNumber,
        outcome,
      });
    }
  }

  // Rolling win rate over chronological battles
  for (let i = 0; i < battles.length; i += 1) {
    const window = battles.slice(Math.max(0, i + 1 - ROLLING_WINDOW), i + 1);
    const tally = emptyTally();
    for (const stored of window) {
      applyOutcome(tally, stored.normalized.outcome);
    }
    rollingWinRate.push({
      battleTime: battles[i]!.battleTimeIso,
      windowSize: window.length,
      wins: tally.wins,
      losses: tally.losses,
      draws: tally.draws,
      winRate: winRate(tally),
    });
  }

  const recentSlice = battles.slice(-RECENT_WINDOW);
  const recent = emptyTally();
  for (const stored of recentSlice) {
    applyOutcome(recent, stored.normalized.outcome);
  }

  const newestFirstOutcomes = [...battles]
    .reverse()
    .map((b) => b.normalized.outcome);

  const earliest = battles[0]?.battleTimeIso ?? null;
  const latest = battles[battles.length - 1]?.battleTimeIso ?? null;
  const gamesWithOppCards = battles.filter((b) => b.normalized.opponent.cardNames.length > 0)
    .length;

  const dataLimitations = [
    "Battle log returns only the most recent ~30–40 battles per sync; older history accumulates only as you sync over time.",
    "There is no explicit winner field; outcomes are derived from boatBattleWon, trophyChange, or crowns.",
    "Absolute Ranked/Path of Legend rating history is usually unavailable: ranked battles often omit startingTrophies, and trophyChange may be absent on losses.",
    "Player trophies can reflect seasonal trophy-road buckets and should not be treated as Ranked rating.",
    "expLevel / XP fields are legacy and should not be surfaced as live progression.",
    "Card levels exist in raw API payloads but are intentionally ignored in dashboard analytics.",
    "Meta stats reflect a local top-player sample, not the full global meta.",
    "Archetypes are heuristic inferences from win-condition card names, not official labels.",
  ];

  return {
    updatedAt: new Date().toISOString(),
    playerTag: battlesFile.playerTag,
    totalRecordedGames: overall.games,
    wins: overall.wins,
    losses: overall.losses,
    draws: overall.draws,
    unknownOutcomes: overall.unknownOutcomes,
    winRate: winRate(overall),
    coverage: {
      battleCount: overall.games,
      earliestBattleTime: earliest,
      latestBattleTime: latest,
      period: formatCoveragePeriod(earliest, latest),
    },
    streak: {
      current: deriveStreak(newestFirstOutcomes),
      apiCurrentWinLoseStreak: options?.apiCurrentWinLoseStreak ?? null,
    },
    recentPerformance: { windowSize: recentSlice.length, ...toPerformance(recent) },
    longTermPerformance: toPerformance(overall),
    competitivePerformance: toPerformance(competitive),
    byBattleType: [...byType.entries()]
      .map(([battleType, tally]) => ({ battleType, ...toPerformance(tally) }))
      .sort((a, b) => b.games - a.games || a.battleType.localeCompare(b.battleType)),
    byGameMode: [...byMode.entries()]
      .map(([gameMode, tally]) => ({ gameMode, ...toPerformance(tally) }))
      .sort((a, b) => b.games - a.games || a.gameMode.localeCompare(b.gameMode)),
    byDeck: [...byDeck.entries()]
      .map(([deckIdentityKey, tally]) => ({
        deckIdentityKey,
        deckKey: tally.deckKey,
        cards: tally.cards,
        towerTroop: tally.towerTroop,
        archetype: tally.archetype,
        averageElixir: tally.averageElixir,
        firstSeen: tally.firstSeen,
        lastSeen: tally.lastSeen,
        ...toPerformance(tally),
      }))
      .sort((a, b) => b.games - a.games || a.deckIdentityKey.localeCompare(b.deckIdentityKey)),
    againstOpponentCards: [...vsCard.entries()]
      .map(([card, tally]) => ({ card, ...toPerformance(tally) }))
      .sort((a, b) => b.games - a.games || a.card.localeCompare(b.card)),
    againstOpponentDecks: [...vsDeck.entries()]
      .map(([deckIdentityKey, tally]) => ({
        deckIdentityKey,
        deckKey: tally.deckKey,
        cards: tally.cards,
        towerTroop: tally.towerTroop,
        archetype: tally.archetype,
        ...toPerformance(tally),
      }))
      .sort((a, b) => b.games - a.games || a.deckIdentityKey.localeCompare(b.deckIdentityKey)),
    againstArchetypes: [...vsArchetype.entries()]
      .map(([archetype, tally]) => ({ archetype, ...toPerformance(tally) }))
      .sort((a, b) => b.games - a.games || a.archetype.localeCompare(b.archetype)),
    recurringOpponentCards: [...opponentCardAppearances.entries()]
      .map(([card, appearances]) => ({
        card,
        appearances,
        appearanceRate:
          gamesWithOppCards === 0
            ? 0
            : Number((appearances / gamesWithOppCards).toFixed(4)),
      }))
      .sort((a, b) => b.appearances - a.appearances || a.card.localeCompare(b.card)),
    crownDistribution: {
      myCrowns: myCrownCounts,
      opponentCrowns: oppCrownCounts,
    },
    elixirLeaked: {
      averageOverall: average(elixirOverall),
      averageOnWins: average(elixirWins),
      averageOnLosses: average(elixirLosses),
      note: "Elixir leaked is reported by the API per battle participant; lower is generally better but is correlational only.",
    },
    dailySeries: [...daily.entries()]
      .map(([date, tally]) => ({ date, ...toPerformance(tally) }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    rollingWinRate,
    deckUsageOverTime,
    trophyProgression,
    rankedRatingDeltas,
    dataLimitations,
  };
}
