import { desc, eq } from "drizzle-orm";
import type { ContextFile } from "../../types/storage.js";
import { getDb } from "../client.js";
import { contextSnapshots } from "../schema.js";

export async function saveContextSnapshot(
  playerId: string,
  context: ContextFile,
  syncRunId?: string | null,
): Promise<string> {
  const db = getDb();
  const [row] = await db
    .insert(contextSnapshots)
    .values({
      playerId,
      syncRunId: syncRunId ?? null,
      capturedAt: new Date(context.updatedAt),
      upcomingChests: context.upcomingChests as unknown as Record<string, unknown>,
      events: context.events as unknown as Record<string, unknown>,
      clan: context.clan as unknown as Record<string, unknown>,
      leaderboards: context.leaderboards as unknown as Record<string, unknown>,
    })
    .returning({ id: contextSnapshots.id });
  return row.id;
}

export async function loadLatestContextFile(
  playerId: string,
  playerTag: string,
): Promise<ContextFile | null> {
  const db = getDb();
  const row = await db.query.contextSnapshots.findFirst({
    where: eq(contextSnapshots.playerId, playerId),
    orderBy: [desc(contextSnapshots.capturedAt)],
  });
  if (!row) return null;
  return {
    updatedAt: row.capturedAt.toISOString(),
    playerTag,
    upcomingChests: row.upcomingChests as ContextFile["upcomingChests"],
    events: row.events as ContextFile["events"],
    clan: row.clan as ContextFile["clan"],
    leaderboards: row.leaderboards as ContextFile["leaderboards"],
  };
}
