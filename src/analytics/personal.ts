import type { BattlesFile, PersonalAnalytics } from "../types/storage.js";
import { formatCoveragePeriod } from "../utils/dates.js";
import { deckKey, normalizeDeckCards } from "../utils/deck.js";
import { resolveBattleOutcome, type BattleOutcome } from "../utils/outcome.js";

const RECENT_WINDOW = 25;

type Tally = {
  games: number;
  wins: number;
  losses: number;
  draws: number;
  unknownOutcomes: number;
};

function emptyTally(): Tally {
  return { games: 0, wins: 0, losses: 0, draws: 0, unknownOutcomes: 0 };
}

function applyOutcome(tally: Tally, outcome: BattleOutcome): void {
  tally.games += 1;
  if (outcome === "win") tally.wins += 1;
  else if (outcome === "loss") tally.losses += 1;
  else if (outcome === "draw") tally.draws += 1;
  else tally.unknownOutcomes += 1;
}

function winRate(tally: Pick<Tally, "wins" | "losses" | "draws">): number | null {
  const decided = tally.wins + tally.losses + tally.draws;
  if (decided === 0) return null;
  return Number((tally.wins / decided).toFixed(4));
}

export function buildPersonalAnalytics(battlesFile: BattlesFile): PersonalAnalytics {
  const battles = [...battlesFile.battles].sort((a, b) =>
    a.battleTimeIso < b.battleTimeIso ? -1 : a.battleTimeIso > b.battleTimeIso ? 1 : 0,
  );

  const overall = emptyTally();
  const byMode = new Map<string, Tally>();
  const byDeck = new Map<
    string,
    Tally & { cards: string[]; firstSeen: string; lastSeen: string }
  >();
  const vsCard = new Map<string, Tally>();
  const vsDeck = new Map<string, Tally & { cards: string[] }>();
  const opponentCardAppearances = new Map<string, number>();
  const trophyProgression: PersonalAnalytics["trophyProgression"] = [];
  const deckChangesOverTime: PersonalAnalytics["deckChangesOverTime"] = [];

  let previousDeckKey: string | null = null;

  for (const stored of battles) {
    const battle = stored.raw;
    const outcome = resolveBattleOutcome(battle);
    applyOutcome(overall, outcome);

    const modeName = battle.gameMode?.name ?? battle.type ?? "unknown";
    const modeTally = byMode.get(modeName) ?? emptyTally();
    applyOutcome(modeTally, outcome);
    byMode.set(modeName, modeTally);

    const selfCards = battle.team?.[0]?.cards;
    const selfDeckCards = normalizeDeckCards(selfCards);
    const selfDeck = deckKey(selfCards);
    if (selfDeck) {
      const existing = byDeck.get(selfDeck);
      if (existing) {
        applyOutcome(existing, outcome);
        existing.lastSeen = stored.battleTimeIso;
      } else {
        const tally = emptyTally();
        applyOutcome(tally, outcome);
        byDeck.set(selfDeck, {
          ...tally,
          cards: selfDeckCards,
          firstSeen: stored.battleTimeIso,
          lastSeen: stored.battleTimeIso,
        });
      }

      deckChangesOverTime.push({
        battleTime: stored.battleTimeIso,
        deckKey: selfDeck,
        cards: selfDeckCards,
        changedFromPrevious: previousDeckKey != null && previousDeckKey !== selfDeck,
      });
      previousDeckKey = selfDeck;
    }

    const oppCards = battle.opponent?.[0]?.cards;
    const oppDeckCards = normalizeDeckCards(oppCards);
    const oppDeck = deckKey(oppCards);
    for (const card of oppDeckCards) {
      opponentCardAppearances.set(card, (opponentCardAppearances.get(card) ?? 0) + 1);
      const tally = vsCard.get(card) ?? emptyTally();
      applyOutcome(tally, outcome);
      vsCard.set(card, tally);
    }
    if (oppDeck) {
      const existing = vsDeck.get(oppDeck);
      if (existing) {
        applyOutcome(existing, outcome);
      } else {
        const tally = emptyTally();
        applyOutcome(tally, outcome);
        vsDeck.set(oppDeck, { ...tally, cards: oppDeckCards });
      }
    }

    const self = battle.team?.[0];
    if (typeof self?.startingTrophies === "number") {
      const change = typeof self.trophyChange === "number" ? self.trophyChange : null;
      trophyProgression.push({
        battleTime: stored.battleTimeIso,
        startingTrophies: self.startingTrophies,
        trophyChange: change,
        endingTrophies: change == null ? null : self.startingTrophies + change,
        gameMode: modeName,
      });
    }
  }

  const chronological = battles;
  const recentSlice = chronological.slice(-RECENT_WINDOW);
  const recent = emptyTally();
  for (const stored of recentSlice) {
    applyOutcome(recent, resolveBattleOutcome(stored.raw));
  }

  const earliest = chronological[0]?.battleTimeIso ?? null;
  const latest = chronological[chronological.length - 1]?.battleTimeIso ?? null;
  const gamesWithOppCards = chronological.filter((b) => (b.raw.opponent?.[0]?.cards?.length ?? 0) > 0)
    .length;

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
    recentPerformance: {
      windowSize: recentSlice.length,
      wins: recent.wins,
      losses: recent.losses,
      draws: recent.draws,
      unknownOutcomes: recent.unknownOutcomes,
      winRate: winRate(recent),
    },
    longTermPerformance: {
      wins: overall.wins,
      losses: overall.losses,
      draws: overall.draws,
      unknownOutcomes: overall.unknownOutcomes,
      winRate: winRate(overall),
    },
    byGameMode: [...byMode.entries()]
      .map(([gameMode, tally]) => ({
        gameMode,
        games: tally.games,
        wins: tally.wins,
        losses: tally.losses,
        draws: tally.draws,
        winRate: winRate(tally),
      }))
      .sort((a, b) => b.games - a.games || a.gameMode.localeCompare(b.gameMode)),
    byDeck: [...byDeck.entries()]
      .map(([key, tally]) => ({
        deckKey: key,
        cards: tally.cards,
        games: tally.games,
        wins: tally.wins,
        losses: tally.losses,
        draws: tally.draws,
        winRate: winRate(tally),
        firstSeen: tally.firstSeen,
        lastSeen: tally.lastSeen,
      }))
      .sort((a, b) => b.games - a.games || a.deckKey.localeCompare(b.deckKey)),
    againstOpponentCards: [...vsCard.entries()]
      .map(([card, tally]) => ({
        card,
        games: tally.games,
        wins: tally.wins,
        losses: tally.losses,
        draws: tally.draws,
        winRate: winRate(tally),
      }))
      .sort((a, b) => b.games - a.games || a.card.localeCompare(b.card)),
    againstOpponentDecks: [...vsDeck.entries()]
      .map(([key, tally]) => ({
        deckKey: key,
        cards: tally.cards,
        games: tally.games,
        wins: tally.wins,
        losses: tally.losses,
        draws: tally.draws,
        winRate: winRate(tally),
      }))
      .sort((a, b) => b.games - a.games || a.deckKey.localeCompare(b.deckKey)),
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
    trophyProgression,
    deckChangesOverTime,
  };
}
