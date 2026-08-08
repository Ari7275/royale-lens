CREATE TABLE "analytics_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"computed_at" timestamp with time zone NOT NULL,
	"payload" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "battle_cards" (
	"id" serial PRIMARY KEY NOT NULL,
	"battle_id" text NOT NULL,
	"side" text NOT NULL,
	"card_name" text NOT NULL,
	"card_id" integer,
	"mode" text DEFAULT 'normal' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"elixir_cost" integer,
	"rarity" text,
	"is_support" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "battles" (
	"id" text PRIMARY KEY NOT NULL,
	"player_id" uuid NOT NULL,
	"battle_time" text NOT NULL,
	"battle_time_iso" timestamp with time zone NOT NULL,
	"first_seen_at" timestamp with time zone NOT NULL,
	"type" text NOT NULL,
	"game_mode" text,
	"game_mode_id" integer,
	"deck_selection" text,
	"arena" text,
	"league_number" integer,
	"is_competitive" boolean DEFAULT false NOT NULL,
	"is_boat_battle" boolean DEFAULT false NOT NULL,
	"outcome" text NOT NULL,
	"team_size" integer DEFAULT 1 NOT NULL,
	"opponent_size" integer DEFAULT 1 NOT NULL,
	"me_tag" text,
	"me_name" text,
	"me_crowns" integer,
	"me_elixir_leaked" real,
	"me_starting_trophies" integer,
	"me_trophy_change" integer,
	"me_deck_key" text,
	"me_deck_identity_key" text,
	"me_deployment_key" text,
	"me_archetype" text,
	"me_average_elixir" real,
	"me_tower_troop" text,
	"me_cards" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"me_card_names" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"me_support_cards" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"opponent_tag" text,
	"opponent_name" text,
	"opponent_clan_tag" text,
	"opponent_clan_name" text,
	"opponent_crowns" integer,
	"opponent_deck_key" text,
	"opponent_deck_identity_key" text,
	"opponent_deployment_key" text,
	"opponent_archetype" text,
	"opponent_average_elixir" real,
	"opponent_tower_troop" text,
	"opponent_cards" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"opponent_card_names" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"opponent_support_cards" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"event_tag" text,
	"tournament_tag" text,
	"boat_battle_side" text,
	"boat_battle_won" boolean,
	"normalized" jsonb NOT NULL,
	"raw" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cards" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"rarity" text,
	"elixir_cost" integer,
	"max_level" integer,
	"max_evolution_level" integer,
	"icon_url_medium" text,
	"icon_url_evolution" text,
	"icon_url_hero" text,
	"is_support" boolean DEFAULT false NOT NULL,
	"raw" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "context_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"sync_run_id" uuid,
	"captured_at" timestamp with time zone NOT NULL,
	"upcoming_chests" jsonb NOT NULL,
	"events" jsonb NOT NULL,
	"clan" jsonb NOT NULL,
	"leaderboards" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leaderboard_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sync_run_id" uuid,
	"source" text NOT NULL,
	"captured_at" timestamp with time zone NOT NULL,
	"rank" integer NOT NULL,
	"player_tag" text NOT NULL,
	"player_name" text,
	"trophies" integer,
	"elo_rating" integer,
	"clan_name" text,
	"raw" jsonb
);
--> statement-breakpoint
CREATE TABLE "meta_observations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sync_run_id" uuid NOT NULL,
	"player_tag" text NOT NULL,
	"captured_at" timestamp with time zone NOT NULL,
	"rank" integer,
	"trophies" integer,
	"elo_rating" integer,
	"deck_key" text NOT NULL,
	"deck_identity_key" text NOT NULL,
	"archetype" text,
	"average_elixir" real,
	"tower_troop" text,
	"card_names" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cards" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"support_cards" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"path_of_legend" jsonb
);
--> statement-breakpoint
CREATE TABLE "meta_players" (
	"tag" text PRIMARY KEY NOT NULL,
	"name" text,
	"last_seen_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"sync_run_id" uuid,
	"captured_at" timestamp with time zone NOT NULL,
	"trophies" integer,
	"best_trophies" integer,
	"arena" text,
	"wins" integer,
	"losses" integer,
	"battle_count" integer,
	"current_win_lose_streak" integer,
	"path_of_legend" jsonb,
	"league_statistics" jsonb,
	"current_deck_identity_key" text,
	"raw" jsonb
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tag" text NOT NULL,
	"name" text,
	"clan_tag" text,
	"clan_name" text,
	"arena" text,
	"trophies" integer,
	"best_trophies" integer,
	"favourite_card" text,
	"is_primary" boolean DEFAULT false NOT NULL,
	"summary" jsonb NOT NULL,
	"raw" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sync_type" text NOT NULL,
	"player_tag" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"status" text DEFAULT 'running' NOT NULL,
	"error_message" text,
	"stats" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "analytics_snapshots" ADD CONSTRAINT "analytics_snapshots_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "battle_cards" ADD CONSTRAINT "battle_cards_battle_id_battles_id_fk" FOREIGN KEY ("battle_id") REFERENCES "public"."battles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "battles" ADD CONSTRAINT "battles_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "context_snapshots" ADD CONSTRAINT "context_snapshots_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "context_snapshots" ADD CONSTRAINT "context_snapshots_sync_run_id_sync_runs_id_fk" FOREIGN KEY ("sync_run_id") REFERENCES "public"."sync_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leaderboard_snapshots" ADD CONSTRAINT "leaderboard_snapshots_sync_run_id_sync_runs_id_fk" FOREIGN KEY ("sync_run_id") REFERENCES "public"."sync_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meta_observations" ADD CONSTRAINT "meta_observations_sync_run_id_sync_runs_id_fk" FOREIGN KEY ("sync_run_id") REFERENCES "public"."sync_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meta_observations" ADD CONSTRAINT "meta_observations_player_tag_meta_players_tag_fk" FOREIGN KEY ("player_tag") REFERENCES "public"."meta_players"("tag") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_snapshots" ADD CONSTRAINT "player_snapshots_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_snapshots" ADD CONSTRAINT "player_snapshots_sync_run_id_sync_runs_id_fk" FOREIGN KEY ("sync_run_id") REFERENCES "public"."sync_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "analytics_snapshots_player_computed_idx" ON "analytics_snapshots" USING btree ("player_id","computed_at");--> statement-breakpoint
CREATE INDEX "battle_cards_battle_side_idx" ON "battle_cards" USING btree ("battle_id","side");--> statement-breakpoint
CREATE INDEX "battle_cards_name_idx" ON "battle_cards" USING btree ("card_name");--> statement-breakpoint
CREATE INDEX "battle_cards_name_side_idx" ON "battle_cards" USING btree ("card_name","side");--> statement-breakpoint
CREATE INDEX "battles_player_time_idx" ON "battles" USING btree ("player_id","battle_time_iso");--> statement-breakpoint
CREATE INDEX "battles_outcome_idx" ON "battles" USING btree ("outcome");--> statement-breakpoint
CREATE INDEX "battles_me_deck_identity_idx" ON "battles" USING btree ("me_deck_identity_key");--> statement-breakpoint
CREATE INDEX "battles_opponent_deck_identity_idx" ON "battles" USING btree ("opponent_deck_identity_key");--> statement-breakpoint
CREATE INDEX "battles_type_idx" ON "battles" USING btree ("type");--> statement-breakpoint
CREATE INDEX "battles_game_mode_idx" ON "battles" USING btree ("game_mode");--> statement-breakpoint
CREATE UNIQUE INDEX "cards_name_uidx" ON "cards" USING btree ("name");--> statement-breakpoint
CREATE INDEX "context_snapshots_player_captured_idx" ON "context_snapshots" USING btree ("player_id","captured_at");--> statement-breakpoint
CREATE INDEX "leaderboard_snapshots_source_captured_idx" ON "leaderboard_snapshots" USING btree ("source","captured_at");--> statement-breakpoint
CREATE INDEX "leaderboard_snapshots_tag_idx" ON "leaderboard_snapshots" USING btree ("player_tag");--> statement-breakpoint
CREATE UNIQUE INDEX "leaderboard_snapshots_run_rank_uidx" ON "leaderboard_snapshots" USING btree ("sync_run_id","rank");--> statement-breakpoint
CREATE UNIQUE INDEX "meta_observations_run_tag_uidx" ON "meta_observations" USING btree ("sync_run_id","player_tag");--> statement-breakpoint
CREATE INDEX "meta_observations_deck_identity_idx" ON "meta_observations" USING btree ("deck_identity_key");--> statement-breakpoint
CREATE INDEX "meta_observations_captured_idx" ON "meta_observations" USING btree ("captured_at");--> statement-breakpoint
CREATE INDEX "player_snapshots_player_captured_idx" ON "player_snapshots" USING btree ("player_id","captured_at");--> statement-breakpoint
CREATE UNIQUE INDEX "players_tag_uidx" ON "players" USING btree ("tag");--> statement-breakpoint
CREATE INDEX "players_primary_idx" ON "players" USING btree ("is_primary");--> statement-breakpoint
CREATE INDEX "sync_runs_type_started_idx" ON "sync_runs" USING btree ("sync_type","started_at");--> statement-breakpoint
CREATE INDEX "sync_runs_status_idx" ON "sync_runs" USING btree ("status");