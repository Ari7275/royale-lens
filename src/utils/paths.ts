import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const DATA_DIR = path.join(projectRoot, "data");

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
