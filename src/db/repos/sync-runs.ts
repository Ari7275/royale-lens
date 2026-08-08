import { eq } from "drizzle-orm";
import { getDb } from "../client.js";
import { syncRuns } from "../schema.js";

export type SyncRunType =
  | "full"
  | "player"
  | "battles"
  | "cards"
  | "context"
  | "meta"
  | "build_context"
  | "data_import";

export async function startSyncRun(
  syncType: SyncRunType,
  playerTag?: string | null,
): Promise<string> {
  const db = getDb();
  const [row] = await db
    .insert(syncRuns)
    .values({
      syncType,
      playerTag: playerTag ?? null,
      status: "running",
      stats: {},
    })
    .returning({ id: syncRuns.id });
  return row.id;
}

export async function finishSyncRun(
  id: string,
  result: {
    status: "success" | "error" | "partial";
    errorMessage?: string | null;
    stats?: Record<string, unknown>;
  },
): Promise<void> {
  const db = getDb();
  await db
    .update(syncRuns)
    .set({
      finishedAt: new Date(),
      status: result.status,
      errorMessage: result.errorMessage ?? null,
      stats: result.stats ?? {},
    })
    .where(eq(syncRuns.id, id));
}

export async function getLatestSyncRun(syncType?: SyncRunType) {
  const db = getDb();
  const rows = await db.query.syncRuns.findMany({
    where: syncType ? eq(syncRuns.syncType, syncType) : undefined,
    orderBy: (t, { desc }) => [desc(t.startedAt)],
    limit: 1,
  });
  return rows[0] ?? null;
}
