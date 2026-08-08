import { z } from "zod";

/** Loose card reference used across player profiles, decks, and battles. */
export const apiCardRefSchema = z
  .object({
    name: z.string().optional(),
    id: z.number().optional(),
    level: z.number().optional(),
    maxLevel: z.number().optional(),
    starLevel: z.number().optional(),
    evolutionLevel: z.number().optional(),
    maxEvolutionLevel: z.number().optional(),
    elixirCost: z.number().optional(),
    rarity: z.string().optional(),
    count: z.number().optional(),
    iconUrls: z.record(z.string()).optional(),
  })
  .passthrough();

export type ApiCardRef = z.infer<typeof apiCardRefSchema>;

export const battlePlayerSchema = z
  .object({
    tag: z.string().optional(),
    name: z.string().optional(),
    crowns: z.number().optional(),
    startingTrophies: z.number().optional(),
    trophyChange: z.number().optional(),
    elixirLeaked: z.number().optional(),
    globalRank: z.number().nullable().optional(),
    kingTowerHitPoints: z.number().optional(),
    princessTowersHitPoints: z.array(z.number()).nullable().optional(),
    clan: z
      .object({
        tag: z.string().optional(),
        name: z.string().optional(),
        badgeId: z.number().optional(),
      })
      .passthrough()
      .optional(),
    cards: z.array(apiCardRefSchema).optional(),
    supportCards: z.array(apiCardRefSchema).optional(),
  })
  .passthrough();

export type BattlePlayer = z.infer<typeof battlePlayerSchema>;

export const battleSchema = z
  .object({
    type: z.string().optional(),
    battleTime: z.string(),
    isLadderTournament: z.boolean().optional(),
    arena: z
      .object({
        id: z.number().optional(),
        name: z.string().optional(),
        rawName: z.string().optional(),
      })
      .passthrough()
      .optional(),
    gameMode: z
      .object({
        id: z.number().optional(),
        name: z.string().optional(),
      })
      .passthrough()
      .optional(),
    deckSelection: z.string().optional(),
    team: z.array(battlePlayerSchema).default([]),
    opponent: z.array(battlePlayerSchema).default([]),
    boatBattleWon: z.boolean().optional(),
    boatBattleSide: z.string().optional(),
    leagueNumber: z.number().optional(),
    eventTag: z.string().optional(),
    tournamentTag: z.string().optional(),
    isHostedMatch: z.boolean().optional(),
    modifiers: z.array(z.unknown()).optional(),
  })
  .passthrough();

export type Battle = z.infer<typeof battleSchema>;

export const playerSchema = z
  .object({
    tag: z.string(),
    name: z.string().optional(),
    trophies: z.number().optional(),
    bestTrophies: z.number().optional(),
    wins: z.number().optional(),
    losses: z.number().optional(),
    battleCount: z.number().optional(),
    threeCrownWins: z.number().optional(),
    currentDeck: z.array(apiCardRefSchema).optional(),
    currentDeckSupportCards: z.array(apiCardRefSchema).optional(),
    cards: z.array(apiCardRefSchema).optional(),
    supportCards: z.array(apiCardRefSchema).optional(),
    arena: z
      .object({
        id: z.number().optional(),
        name: z.string().optional(),
        rawName: z.string().optional(),
      })
      .passthrough()
      .optional(),
    clan: z
      .object({
        tag: z.string().optional(),
        name: z.string().optional(),
        badgeId: z.number().optional(),
      })
      .passthrough()
      .optional(),
    currentFavouriteCard: apiCardRefSchema.optional(),
    currentPathOfLegendSeasonResult: z
      .object({
        leagueNumber: z.number().nullable().optional(),
        trophies: z.number().nullable().optional(),
        rank: z.number().nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    lastPathOfLegendSeasonResult: z
      .object({
        leagueNumber: z.number().nullable().optional(),
        trophies: z.number().nullable().optional(),
        rank: z.number().nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    bestPathOfLegendSeasonResult: z
      .object({
        leagueNumber: z.number().nullable().optional(),
        trophies: z.number().nullable().optional(),
        rank: z.number().nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    leagueStatistics: z.record(z.unknown()).optional(),
    currentWinLoseStreak: z.number().optional(),
    collectionLevel: z.number().optional(),
    legacyTrophyRoadHighScore: z.number().nullable().optional(),
    role: z.string().optional(),
    progress: z.record(z.unknown()).optional(),
    challengeMaxWins: z.number().optional(),
    totalDonations: z.number().optional(),
  })
  .passthrough();

export type Player = z.infer<typeof playerSchema>;

export const cardsResponseSchema = z
  .object({
    items: z.array(z.record(z.unknown())).default([]),
    supportItems: z.array(z.record(z.unknown())).default([]),
  })
  .passthrough();

export type CardsResponse = z.infer<typeof cardsResponseSchema>;

export const rankingItemSchema = z
  .object({
    tag: z.string(),
    name: z.string().optional(),
    rank: z.number().optional(),
    previousRank: z.number().optional(),
    trophies: z.number().optional(),
    expLevel: z.number().optional(),
    eloRating: z.number().optional(),
    clan: z
      .object({
        tag: z.string().optional(),
        name: z.string().optional(),
        badgeId: z.number().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export type RankingItem = z.infer<typeof rankingItemSchema>;

export const rankingListSchema = z
  .object({
    items: z.array(rankingItemSchema).default([]),
    paging: z
      .object({
        cursors: z
          .object({
            after: z.string().optional(),
            before: z.string().optional(),
          })
          .passthrough()
          .optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export type RankingList = z.infer<typeof rankingListSchema>;
