import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/** Primary tracked player profiles. Designed for future multi-player without UX for it yet. */
export const players = pgTable(
  "players",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tag: text("tag").notNull(),
    name: text("name"),
    clanTag: text("clan_tag"),
    clanName: text("clan_name"),
    arena: text("arena"),
    trophies: integer("trophies"),
    bestTrophies: integer("best_trophies"),
    favouriteCard: text("favourite_card"),
    isPrimary: boolean("is_primary").notNull().default(false),
    summary: jsonb("summary").notNull().$type<Record<string, unknown>>(),
    raw: jsonb("raw").notNull().$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("players_tag_uidx").on(table.tag),
    index("players_primary_idx").on(table.isPrimary),
  ],
);

export const syncRuns = pgTable(
  "sync_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    syncType: text("sync_type").notNull(),
    playerTag: text("player_tag"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    status: text("status").notNull().default("running"),
    errorMessage: text("error_message"),
    stats: jsonb("stats").$type<Record<string, unknown>>().notNull().default({}),
  },
  (table) => [
    index("sync_runs_type_started_idx").on(table.syncType, table.startedAt),
    index("sync_runs_status_idx").on(table.status),
  ],
);

/** Point-in-time profile snapshots captured on each player sync. */
export const playerSnapshots = pgTable(
  "player_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    syncRunId: uuid("sync_run_id").references(() => syncRuns.id, { onDelete: "set null" }),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
    trophies: integer("trophies"),
    bestTrophies: integer("best_trophies"),
    arena: text("arena"),
    wins: integer("wins"),
    losses: integer("losses"),
    battleCount: integer("battle_count"),
    currentWinLoseStreak: integer("current_win_lose_streak"),
    pathOfLegend: jsonb("path_of_legend"),
    leagueStatistics: jsonb("league_statistics"),
    currentDeckIdentityKey: text("current_deck_identity_key"),
    raw: jsonb("raw").$type<Record<string, unknown>>(),
  },
  (table) => [
    index("player_snapshots_player_captured_idx").on(table.playerId, table.capturedAt),
  ],
);

/**
 * Historical battles. `id` is the deterministic collector hash.
 * Older battles are never deleted when the API window moves on.
 */
export const battles = pgTable(
  "battles",
  {
    id: text("id").primaryKey(),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    battleTime: text("battle_time").notNull(),
    battleTimeIso: timestamp("battle_time_iso", { withTimezone: true }).notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull(),
    type: text("type").notNull(),
    gameMode: text("game_mode"),
    gameModeId: integer("game_mode_id"),
    deckSelection: text("deck_selection"),
    arena: text("arena"),
    leagueNumber: integer("league_number"),
    isCompetitive: boolean("is_competitive").notNull().default(false),
    isBoatBattle: boolean("is_boat_battle").notNull().default(false),
    outcome: text("outcome").notNull(),
    teamSize: integer("team_size").notNull().default(1),
    opponentSize: integer("opponent_size").notNull().default(1),
    meTag: text("me_tag"),
    meName: text("me_name"),
    meCrowns: integer("me_crowns"),
    meElixirLeaked: real("me_elixir_leaked"),
    meStartingTrophies: integer("me_starting_trophies"),
    meTrophyChange: integer("me_trophy_change"),
    meDeckKey: text("me_deck_key"),
    meDeckIdentityKey: text("me_deck_identity_key"),
    meDeploymentKey: text("me_deployment_key"),
    meArchetype: text("me_archetype"),
    meAverageElixir: real("me_average_elixir"),
    meTowerTroop: text("me_tower_troop"),
    meCards: jsonb("me_cards").notNull().$type<unknown[]>().default([]),
    meCardNames: jsonb("me_card_names").notNull().$type<string[]>().default([]),
    meSupportCards: jsonb("me_support_cards").notNull().$type<unknown[]>().default([]),
    opponentTag: text("opponent_tag"),
    opponentName: text("opponent_name"),
    opponentClanTag: text("opponent_clan_tag"),
    opponentClanName: text("opponent_clan_name"),
    opponentCrowns: integer("opponent_crowns"),
    opponentDeckKey: text("opponent_deck_key"),
    opponentDeckIdentityKey: text("opponent_deck_identity_key"),
    opponentDeploymentKey: text("opponent_deployment_key"),
    opponentArchetype: text("opponent_archetype"),
    opponentAverageElixir: real("opponent_average_elixir"),
    opponentTowerTroop: text("opponent_tower_troop"),
    opponentCards: jsonb("opponent_cards").notNull().$type<unknown[]>().default([]),
    opponentCardNames: jsonb("opponent_card_names").notNull().$type<string[]>().default([]),
    opponentSupportCards: jsonb("opponent_support_cards").notNull().$type<unknown[]>().default([]),
    eventTag: text("event_tag"),
    tournamentTag: text("tournament_tag"),
    boatBattleSide: text("boat_battle_side"),
    boatBattleWon: boolean("boat_battle_won"),
    normalized: jsonb("normalized").notNull().$type<Record<string, unknown>>(),
    raw: jsonb("raw").notNull().$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("battles_player_time_idx").on(table.playerId, table.battleTimeIso),
    index("battles_outcome_idx").on(table.outcome),
    index("battles_me_deck_identity_idx").on(table.meDeckIdentityKey),
    index("battles_opponent_deck_identity_idx").on(table.opponentDeckIdentityKey),
    index("battles_type_idx").on(table.type),
    index("battles_game_mode_idx").on(table.gameMode),
  ],
);

/** Per-card rows for efficient card appearance / combination queries. Levels omitted. */
export const battleCards = pgTable(
  "battle_cards",
  {
    id: serial("id").primaryKey(),
    battleId: text("battle_id")
      .notNull()
      .references(() => battles.id, { onDelete: "cascade" }),
    side: text("side").notNull(),
    cardName: text("card_name").notNull(),
    cardId: integer("card_id"),
    mode: text("mode").notNull().default("normal"),
    position: integer("position").notNull().default(0),
    elixirCost: integer("elixir_cost"),
    rarity: text("rarity"),
    isSupport: boolean("is_support").notNull().default(false),
  },
  (table) => [
    index("battle_cards_battle_side_idx").on(table.battleId, table.side),
    index("battle_cards_name_idx").on(table.cardName),
    index("battle_cards_name_side_idx").on(table.cardName, table.side),
  ],
);

/** Official Supercell card catalog. */
export const cards = pgTable(
  "cards",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    rarity: text("rarity"),
    elixirCost: integer("elixir_cost"),
    maxLevel: integer("max_level"),
    maxEvolutionLevel: integer("max_evolution_level"),
    iconUrlMedium: text("icon_url_medium"),
    iconUrlEvolution: text("icon_url_evolution"),
    iconUrlHero: text("icon_url_hero"),
    isSupport: boolean("is_support").notNull().default(false),
    raw: jsonb("raw").$type<Record<string, unknown>>(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("cards_name_uidx").on(table.name)],
);

export const contextSnapshots = pgTable(
  "context_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    syncRunId: uuid("sync_run_id").references(() => syncRuns.id, { onDelete: "set null" }),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
    upcomingChests: jsonb("upcoming_chests").notNull().$type<Record<string, unknown>>(),
    events: jsonb("events").notNull().$type<Record<string, unknown>>(),
    clan: jsonb("clan").notNull().$type<Record<string, unknown>>(),
    leaderboards: jsonb("leaderboards").notNull().$type<Record<string, unknown>>(),
  },
  (table) => [
    index("context_snapshots_player_captured_idx").on(table.playerId, table.capturedAt),
  ],
);

/** Historical leaderboard row captures (one row per rank entry per capture). */
export const leaderboardSnapshots = pgTable(
  "leaderboard_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    syncRunId: uuid("sync_run_id").references(() => syncRuns.id, { onDelete: "cascade" }),
    source: text("source").notNull(),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
    rank: integer("rank").notNull(),
    playerTag: text("player_tag").notNull(),
    playerName: text("player_name"),
    trophies: integer("trophies"),
    eloRating: integer("elo_rating"),
    clanName: text("clan_name"),
    raw: jsonb("raw").$type<Record<string, unknown>>(),
  },
  (table) => [
    index("leaderboard_snapshots_source_captured_idx").on(table.source, table.capturedAt),
    index("leaderboard_snapshots_tag_idx").on(table.playerTag),
    uniqueIndex("leaderboard_snapshots_run_rank_uidx").on(table.syncRunId, table.rank),
  ],
);

/** Deduplicated meta player identity (no giant full profiles). */
export const metaPlayers = pgTable("meta_players", {
  tag: text("tag").primaryKey(),
  name: text("name"),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull(),
});

/**
 * Lean per-sync observations of sampled top players.
 * Stores deck identity + ranked snapshot only — not full card collections.
 */
export const metaObservations = pgTable(
  "meta_observations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    syncRunId: uuid("sync_run_id")
      .notNull()
      .references(() => syncRuns.id, { onDelete: "cascade" }),
    playerTag: text("player_tag")
      .notNull()
      .references(() => metaPlayers.tag, { onDelete: "cascade" }),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
    rank: integer("rank"),
    trophies: integer("trophies"),
    eloRating: integer("elo_rating"),
    deckKey: text("deck_key").notNull(),
    deckIdentityKey: text("deck_identity_key").notNull(),
    archetype: text("archetype"),
    averageElixir: real("average_elixir"),
    towerTroop: text("tower_troop"),
    cardNames: jsonb("card_names").notNull().$type<string[]>().default([]),
    cards: jsonb("cards").notNull().$type<unknown[]>().default([]),
    supportCards: jsonb("support_cards").notNull().$type<unknown[]>().default([]),
    pathOfLegend: jsonb("path_of_legend"),
  },
  (table) => [
    uniqueIndex("meta_observations_run_tag_uidx").on(table.syncRunId, table.playerTag),
    index("meta_observations_deck_identity_idx").on(table.deckIdentityKey),
    index("meta_observations_captured_idx").on(table.capturedAt),
  ],
);

/** Latest (and historical) materialized personal analytics payloads. */
export const analyticsSnapshots = pgTable(
  "analytics_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    computedAt: timestamp("computed_at", { withTimezone: true }).notNull(),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
  },
  (table) => [
    index("analytics_snapshots_player_computed_idx").on(table.playerId, table.computedAt),
  ],
);
