import path from "node:path";

/** Project root — Next API routes and CLI both run with cwd at the repo root. */
export const DATA_DIR = path.join(process.cwd(), "data");

/**
 * Filesystem artifacts.
 * JSON paths remain for one-time `db:migrate-data` import only.
 * Runtime source of truth is PostgreSQL; only markdown outputs are written regularly.
 */
export const DATA_FILES = {
  player: path.join(DATA_DIR, "player.json"),
  battles: path.join(DATA_DIR, "battles.json"),
  cards: path.join(DATA_DIR, "cards.json"),
  meta: path.join(DATA_DIR, "meta.json"),
  context: path.join(DATA_DIR, "context.json"),
  analytics: path.join(DATA_DIR, "analytics.json"),
  coachContext: path.join(DATA_DIR, "coach-context.md"),
  limitations: path.join(DATA_DIR, "API_LIMITATIONS.md"),
} as const;
