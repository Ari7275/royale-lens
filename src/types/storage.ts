import type { Battle, CardsResponse, Player, RankingList } from "./api.js";

export type StoredBattle = {
  id: string;
  battleTime: string;
  battleTimeIso: string;
  firstSeenAt: string;
  raw: Battle;
};

export type BattlesFile = {
  playerTag: string;
  updatedAt: string;
  battleCount: number;
  battles: StoredBattle[];
};

export type PlayerFile = {
  updatedAt: string;
  playerTag: string;
  raw: Player;
};

export type CardsFile = {
  updatedAt: string;
  raw: CardsResponse;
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
  raw: Player;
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
    cards: string[];
    count: number;
    usageRate: number;
    archetypeCandidate: string | null;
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
  leaderboard: RankingList;
  sampleSize: number;
  sampledPlayers: SampledMetaPlayer[];
  failedSamples: Array<{ tag: string; rank?: number; error: string }>;
  derived: MetaDerived;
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
  recentPerformance: {
    windowSize: number;
    wins: number;
    losses: number;
    draws: number;
    unknownOutcomes: number;
    winRate: number | null;
  };
  longTermPerformance: {
    wins: number;
    losses: number;
    draws: number;
    unknownOutcomes: number;
    winRate: number | null;
  };
  byGameMode: Array<{
    gameMode: string;
    games: number;
    wins: number;
    losses: number;
    draws: number;
    winRate: number | null;
  }>;
  byDeck: Array<{
    deckKey: string;
    cards: string[];
    games: number;
    wins: number;
    losses: number;
    draws: number;
    winRate: number | null;
    firstSeen: string;
    lastSeen: string;
  }>;
  againstOpponentCards: Array<{
    card: string;
    games: number;
    wins: number;
    losses: number;
    draws: number;
    winRate: number | null;
  }>;
  againstOpponentDecks: Array<{
    deckKey: string;
    cards: string[];
    games: number;
    wins: number;
    losses: number;
    draws: number;
    winRate: number | null;
  }>;
  recurringOpponentCards: Array<{
    card: string;
    appearances: number;
    appearanceRate: number;
  }>;
  trophyProgression: Array<{
    battleTime: string;
    startingTrophies: number;
    trophyChange: number | null;
    endingTrophies: number | null;
    gameMode: string;
  }>;
  deckChangesOverTime: Array<{
    battleTime: string;
    deckKey: string;
    cards: string[];
    changedFromPrevious: boolean;
  }>;
};
