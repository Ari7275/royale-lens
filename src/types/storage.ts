import type { Battle, CardsResponse, Player, RankingList } from "./api.js";
import type { CardPlayMode } from "../utils/card-mode.js";
import type { BattleOutcome } from "../utils/outcome.js";

export type NormalizedDeckCard = {
  id: number | null;
  name: string;
  elixirCost: number | null;
  rarity: string | null;
  mode: CardPlayMode;
  imageUrl: string | null;
};

export type NormalizedBattleSide = {
  tag: string | null;
  name: string | null;
  clanName: string | null;
  clanTag: string | null;
  crowns: number | null;
  elixirLeaked: number | null;
  startingTrophies: number | null;
  trophyChange: number | null;
  globalRank: number | null;
  kingTowerHitPoints: number | null;
  princessTowersHitPoints: number[] | null;
  cards: NormalizedDeckCard[];
  cardNames: string[];
  supportCards: NormalizedDeckCard[];
  towerTroop: string | null;
  deckKey: string;
  deckIdentityKey: string;
  deploymentKey: string;
  archetype: string | null;
  averageElixir: number | null;
};

export type NormalizedBattle = {
  id: string;
  battleTimeIso: string;
  type: string;
  gameMode: string | null;
  gameModeId: number | null;
  deckSelection: string | null;
  arena: string | null;
  leagueNumber: number | null;
  isCompetitive: boolean;
  isBoatBattle: boolean;
  outcome: BattleOutcome;
  teamSize: number;
  opponentSize: number;
  me: NormalizedBattleSide;
  opponent: NormalizedBattleSide;
  eventTag: string | null;
  tournamentTag: string | null;
  boatBattleSide: string | null;
  boatBattleWon: boolean | null;
};

export type StoredBattle = {
  id: string;
  battleTime: string;
  battleTimeIso: string;
  firstSeenAt: string;
  raw: Battle;
  /** Dashboard-optimized view derived from raw (levels omitted from analytics keys). */
  normalized: NormalizedBattle;
};

export type BattlesFile = {
  playerTag: string;
  updatedAt: string;
  battleCount: number;
  battles: StoredBattle[];
};

export type PlayerSummary = {
  tag: string;
  name: string | null;
  clan: { tag?: string; name?: string; badgeId?: number } | null;
  role: string | null;
  trophies: number | null;
  bestTrophies: number | null;
  arena: string | null;
  wins: number | null;
  losses: number | null;
  battleCount: number | null;
  threeCrownWins: number | null;
  currentWinLoseStreak: number | null;
  collectionLevel: number | null;
  legacyTrophyRoadHighScore: number | null;
  currentDeck: NormalizedDeckCard[];
  towerTroop: string | null;
  currentDeckAverageElixir: number | null;
  currentDeckArchetype: string | null;
  currentDeckIdentityKey: string;
  favouriteCard: string | null;
  pathOfLegend: {
    current: Player["currentPathOfLegendSeasonResult"];
    last: Player["lastPathOfLegendSeasonResult"];
    best: Player["bestPathOfLegendSeasonResult"];
  };
  leagueStatistics: Player["leagueStatistics"];
  sideModeProgress: Array<{
    key: string;
    arena: string | null;
    trophies: number | null;
    bestTrophies: number | null;
  }>;
  challengeMaxWins: number | null;
  totalDonations: number | null;
};

export type PlayerFile = {
  updatedAt: string;
  playerTag: string;
  raw: Player;
  summary: PlayerSummary;
};

export type CardsFile = {
  updatedAt: string;
  raw: CardsResponse;
  index: {
    byId: Record<string, { name: string; imageUrl: string | null; elixirCost: number | null; rarity: string | null }>;
    byName: Record<string, { id: number | null; imageUrl: string | null; elixirCost: number | null; rarity: string | null }>;
  };
};

export type SampledMetaPlayer = {
  tag: string;
  rank?: number;
  trophies?: number;
  eloRating?: number;
  name?: string;
  fetchedAt: string;
  currentDeck: Player["currentDeck"];
  currentDeckSupportCards: Player["currentDeckSupportCards"];
  deckKey: string;
  deckIdentityKey: string;
  archetype: string | null;
  averageElixir: number | null;
  pathOfLegend: Player["currentPathOfLegendSeasonResult"];
  /** Intentionally omitted: full raw profile (cards/badges/achievements) to keep meta lean. */
};

export type MetaDerived = {
  sampleSizeRequested: number;
  sampleSizeFetched: number;
  commonlyUsedCards: Array<{
    name: string;
    count: number;
    usageRate: number;
  }>;
  commonlyUsedDecks: Array<{
    deckKey: string;
    deckIdentityKey: string;
    cards: string[];
    towerTroop: string | null;
    count: number;
    usageRate: number;
    archetypeCandidate: string | null;
  }>;
  commonlyUsedTowerTroops: Array<{
    name: string;
    count: number;
    usageRate: number;
  }>;
  archetypeCandidates: Array<{
    archetype: string;
    count: number;
    usageRate: number;
  }>;
  cardUsageAmongSample: Array<{
    name: string;
    count: number;
    usageRate: number;
  }>;
};

export type MetaFile = {
  updatedAt: string;
  leaderboardSource: "trophy" | "pathOfLegend";
  leaderboardPreference: "trophy" | "pathOfLegend" | "auto";
  disclaimer: string;
  leaderboard: RankingList;
  sampleSize: number;
  sampledPlayers: SampledMetaPlayer[];
  failedSamples: Array<{ tag: string; rank?: number; error: string }>;
  derived: MetaDerived;
};

export type ContextFile = {
  updatedAt: string;
  playerTag: string;
  upcomingChests: {
    fetchedAt: string | null;
    items: Array<{ index: number; name: string }>;
    error: string | null;
  };
  events: {
    fetchedAt: string | null;
    items: unknown[];
    error: string | null;
  };
  clan: {
    fetchedAt: string | null;
    tag: string | null;
    profile: unknown | null;
    currentRiverRace: unknown | null;
    error: string | null;
  };
  leaderboards: {
    fetchedAt: string | null;
    items: Array<{ id: number; name: string }>;
    error: string | null;
  };
};

export type PerformanceTally = {
  games: number;
  wins: number;
  losses: number;
  draws: number;
  unknownOutcomes: number;
  winRate: number | null;
};

export type PersonalAnalytics = {
  updatedAt: string;
  playerTag: string;
  totalRecordedGames: number;
  wins: number;
  losses: number;
  draws: number;
  unknownOutcomes: number;
  winRate: number | null;
  coverage: {
    battleCount: number;
    earliestBattleTime: string | null;
    latestBattleTime: string | null;
    period: string;
  };
  streak: {
    /** Derived from newest → oldest stored battles. */
    current: { kind: "win" | "loss" | "none"; length: number };
    /** From player profile `currentWinLoseStreak` when available (API signed streak). */
    apiCurrentWinLoseStreak: number | null;
  };
  recentPerformance: PerformanceTally & { windowSize: number };
  longTermPerformance: PerformanceTally;
  competitivePerformance: PerformanceTally;
  byBattleType: Array<PerformanceTally & { battleType: string }>;
  byGameMode: Array<PerformanceTally & { gameMode: string }>;
  byDeck: Array<
    PerformanceTally & {
      deckKey: string;
      deckIdentityKey: string;
      cards: string[];
      towerTroop: string | null;
      archetype: string | null;
      averageElixir: number | null;
      firstSeen: string;
      lastSeen: string;
    }
  >;
  againstOpponentCards: Array<PerformanceTally & { card: string }>;
  againstOpponentDecks: Array<
    PerformanceTally & {
      deckKey: string;
      deckIdentityKey: string;
      cards: string[];
      towerTroop: string | null;
      archetype: string | null;
    }
  >;
  againstArchetypes: Array<PerformanceTally & { archetype: string }>;
  recurringOpponentCards: Array<{
    card: string;
    appearances: number;
    appearanceRate: number;
  }>;
  crownDistribution: {
    myCrowns: Record<string, number>;
    opponentCrowns: Record<string, number>;
  };
  elixirLeaked: {
    averageOverall: number | null;
    averageOnWins: number | null;
    averageOnLosses: number | null;
    note: string;
  };
  dailySeries: Array<{
    date: string;
    games: number;
    wins: number;
    losses: number;
    draws: number;
    winRate: number | null;
  }>;
  rollingWinRate: Array<{
    battleTime: string;
    windowSize: number;
    wins: number;
    losses: number;
    draws: number;
    winRate: number | null;
  }>;
  deckUsageOverTime: Array<{
    battleTime: string;
    deckIdentityKey: string;
    cards: string[];
    changedFromPrevious: boolean;
  }>;
  trophyProgression: Array<{
    battleTime: string;
    startingTrophies: number;
    trophyChange: number | null;
    endingTrophies: number | null;
    gameMode: string;
  }>;
  rankedRatingDeltas: Array<{
    battleTime: string;
    trophyChange: number;
    leagueNumber: number | null;
    outcome: BattleOutcome;
  }>;
  dataLimitations: string[];
};
