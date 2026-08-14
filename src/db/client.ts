import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

let sqlClient: ReturnType<typeof postgres> | null = null;
let dbInstance: Db | null = null;

function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL is required. Add it to .env (e.g. postgresql://localhost:5432/royale_lens).",
    );
  }
  return url;
}

function isLocalUrl(url: string): boolean {
  return /localhost|127\.0\.0\.1/i.test(url);
}

function isPooledUrl(url: string): boolean {
  return /-pooler\./i.test(url) || /[?&]pgbouncer=true/i.test(url);
}

function createSqlClient(url: string): ReturnType<typeof postgres> {
  const isLocal = isLocalUrl(url);
  const isPooled = isPooledUrl(url);
  const isServerless = process.env.VERCEL === "1";

  return postgres(url, {
    max: isServerless || isPooled ? 1 : 10,
    idle_timeout: 20,
    max_lifetime: 60 * 30,
    connect_timeout: 10,
    ssl: isLocal ? false : "require",
    prepare: !isPooled,
  });
}

export function getDb(): Db {
  if (dbInstance) return dbInstance;
  const url = requireDatabaseUrl();
  sqlClient = createSqlClient(url);
  dbInstance = drizzle(sqlClient, { schema });
  return dbInstance;
}

export async function closeDb(): Promise<void> {
  if (sqlClient) {
    await sqlClient.end({ timeout: 5 });
    sqlClient = null;
    dbInstance = null;
  }
}
