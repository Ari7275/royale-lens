import { and, desc, eq, ne } from "drizzle-orm";
import type { PlayerFile, PlayerSummary } from "../../types/storage.js";
import type { Player } from "../../types/api.js";
import { getDb } from "../client.js";
import { playerSnapshots, players } from "../schema.js";

export async function upsertPlayer(
  playerFile: PlayerFile,
  options?: { syncRunId?: string | null; markPrimary?: boolean },
): Promise<{ playerId: string; snapshotId: string }> {
  const db = getDb();
  const summary = playerFile.summary;
  const now = new Date(playerFile.updatedAt);
  const markPrimary = options?.markPrimary !== false;

  if (markPrimary) {
    await db
      .update(players)
      .set({ isPrimary: false })
      .where(and(eq(players.isPrimary, true), ne(players.tag, playerFile.playerTag)));
  }

  const [row] = await db
    .insert(players)
    .values({
      tag: playerFile.playerTag,
      name: summary.name,
      clanTag: summary.clan?.tag ?? null,
      clanName: summary.clan?.name ?? null,
      arena: summary.arena,
      trophies: summary.trophies,
      bestTrophies: summary.bestTrophies,
      favouriteCard: summary.favouriteCard,
      isPrimary: markPrimary,
      summary: summary as unknown as Record<string, unknown>,
      raw: playerFile.raw as unknown as Record<string, unknown>,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: players.tag,
      set: {
        name: summary.name,
        clanTag: summary.clan?.tag ?? null,
        clanName: summary.clan?.name ?? null,
        arena: summary.arena,
        trophies: summary.trophies,
        bestTrophies: summary.bestTrophies,
        favouriteCard: summary.favouriteCard,
        isPrimary: markPrimary,
        summary: summary as unknown as Record<string, unknown>,
        raw: playerFile.raw as unknown as Record<string, unknown>,
        updatedAt: now,
      },
    })
    .returning({ id: players.id });

  const [snapshot] = await db
    .insert(playerSnapshots)
    .values({
      playerId: row.id,
      syncRunId: options?.syncRunId ?? null,
      capturedAt: now,
      trophies: summary.trophies,
      bestTrophies: summary.bestTrophies,
      arena: summary.arena,
      wins: summary.wins,
      losses: summary.losses,
      battleCount: summary.battleCount,
      currentWinLoseStreak: summary.currentWinLoseStreak,
      pathOfLegend: summary.pathOfLegend as unknown as Record<string, unknown>,
      leagueStatistics: summary.leagueStatistics as unknown as Record<string, unknown>,
      currentDeckIdentityKey: summary.currentDeckIdentityKey,
      raw: playerFile.raw as unknown as Record<string, unknown>,
    })
    .returning({ id: playerSnapshots.id });

  return { playerId: row.id, snapshotId: snapshot.id };
}

export async function getPlayerByTag(tag: string) {
  const db = getDb();
  return db.query.players.findFirst({ where: eq(players.tag, tag) });
}

export async function getPrimaryPlayer() {
  const db = getDb();
  const primary = await db.query.players.findFirst({
    where: eq(players.isPrimary, true),
  });
  if (primary) return primary;
  return db.query.players.findFirst({ orderBy: [desc(players.updatedAt)] });
}

export function playerRowToFile(row: typeof players.$inferSelect): PlayerFile {
  return {
    updatedAt: row.updatedAt.toISOString(),
    playerTag: row.tag,
    raw: row.raw as unknown as Player,
    summary: row.summary as unknown as PlayerSummary,
  };
}

export async function loadPlayerFile(tag?: string): Promise<PlayerFile | null> {
  const row = tag ? await getPlayerByTag(tag) : await getPrimaryPlayer();
  return row ? playerRowToFile(row) : null;
}
