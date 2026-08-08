import { desc, eq } from "drizzle-orm";
import type { PersonalAnalytics } from "../../types/storage.js";
import { getDb } from "../client.js";
import { analyticsSnapshots } from "../schema.js";

export async function saveAnalyticsSnapshot(
  playerId: string,
  analytics: PersonalAnalytics,
): Promise<string> {
  const db = getDb();
  const [row] = await db
    .insert(analyticsSnapshots)
    .values({
      playerId,
      computedAt: new Date(analytics.updatedAt),
      payload: analytics as unknown as Record<string, unknown>,
    })
    .returning({ id: analyticsSnapshots.id });
  return row.id;
}

export async function loadLatestAnalytics(
  playerId: string,
): Promise<PersonalAnalytics | null> {
  const db = getDb();
  const row = await db.query.analyticsSnapshots.findFirst({
    where: eq(analyticsSnapshots.playerId, playerId),
    orderBy: [desc(analyticsSnapshots.computedAt)],
  });
  if (!row) return null;
  return row.payload as unknown as PersonalAnalytics;
}
