import { asc, count, desc, eq } from "drizzle-orm";
import type { Battle } from "../../types/api.js";
import type {
  BattlesFile,
  NormalizedBattle,
  NormalizedDeckCard,
  StoredBattle,
} from "../../types/storage.js";
import { getDb } from "../client.js";
import { battleCards, battles } from "../schema.js";

type BattleCardInsert = typeof battleCards.$inferInsert;

function cardsToRows(
  battleId: string,
  side: "me" | "opponent",
  cards: NormalizedDeckCard[],
  isSupport: boolean,
): BattleCardInsert[] {
  return cards.map((card, position) => ({
    battleId,
    side,
    cardName: card.name,
    cardId: card.id,
    mode: card.mode,
    position,
    elixirCost: card.elixirCost,
    rarity: card.rarity,
    isSupport,
  }));
}

function storedToRow(playerId: string, stored: StoredBattle) {
  const n = stored.normalized;
  return {
    id: stored.id,
    playerId,
    battleTime: stored.battleTime,
    battleTimeIso: new Date(stored.battleTimeIso),
    firstSeenAt: new Date(stored.firstSeenAt),
    type: n.type,
    gameMode: n.gameMode,
    gameModeId: n.gameModeId,
    deckSelection: n.deckSelection,
    arena: n.arena,
    leagueNumber: n.leagueNumber,
    isCompetitive: n.isCompetitive,
    isBoatBattle: n.isBoatBattle,
    outcome: n.outcome,
    teamSize: n.teamSize,
    opponentSize: n.opponentSize,
    meTag: n.me.tag,
    meName: n.me.name,
    meCrowns: n.me.crowns,
    meElixirLeaked: n.me.elixirLeaked,
    meStartingTrophies: n.me.startingTrophies,
    meTrophyChange: n.me.trophyChange,
    meDeckKey: n.me.deckKey,
    meDeckIdentityKey: n.me.deckIdentityKey,
    meDeploymentKey: n.me.deploymentKey,
    meArchetype: n.me.archetype,
    meAverageElixir: n.me.averageElixir,
    meTowerTroop: n.me.towerTroop,
    meCards: n.me.cards,
    meCardNames: n.me.cardNames,
    meSupportCards: n.me.supportCards,
    opponentTag: n.opponent.tag,
    opponentName: n.opponent.name,
    opponentClanTag: n.opponent.clanTag,
    opponentClanName: n.opponent.clanName,
    opponentCrowns: n.opponent.crowns,
    opponentDeckKey: n.opponent.deckKey,
    opponentDeckIdentityKey: n.opponent.deckIdentityKey,
    opponentDeploymentKey: n.opponent.deploymentKey,
    opponentArchetype: n.opponent.archetype,
    opponentAverageElixir: n.opponent.averageElixir,
    opponentTowerTroop: n.opponent.towerTroop,
    opponentCards: n.opponent.cards,
    opponentCardNames: n.opponent.cardNames,
    opponentSupportCards: n.opponent.supportCards,
    eventTag: n.eventTag,
    tournamentTag: n.tournamentTag,
    boatBattleSide: n.boatBattleSide,
    boatBattleWon: n.boatBattleWon,
    normalized: n as unknown as Record<string, unknown>,
    raw: stored.raw as unknown as Record<string, unknown>,
    updatedAt: new Date(),
  };
}

function rowToStored(row: typeof battles.$inferSelect): StoredBattle {
  return {
    id: row.id,
    battleTime: row.battleTime,
    battleTimeIso: row.battleTimeIso.toISOString(),
    firstSeenAt: row.firstSeenAt.toISOString(),
    raw: row.raw as unknown as Battle,
    normalized: row.normalized as unknown as NormalizedBattle,
  };
}

async function replaceBattleCards(battleId: string, normalized: NormalizedBattle): Promise<void> {
  const db = getDb();
  await db.delete(battleCards).where(eq(battleCards.battleId, battleId));
  const rows = [
    ...cardsToRows(battleId, "me", normalized.me.cards, false),
    ...cardsToRows(battleId, "me", normalized.me.supportCards, true),
    ...cardsToRows(battleId, "opponent", normalized.opponent.cards, false),
    ...cardsToRows(battleId, "opponent", normalized.opponent.supportCards, true),
  ];
  if (rows.length) {
    await db.insert(battleCards).values(rows);
  }
}

export async function upsertBattles(
  playerId: string,
  incoming: StoredBattle[],
): Promise<{ added: number; refreshed: number; total: number }> {
  const db = getDb();
  let added = 0;
  let refreshed = 0;

  for (const stored of incoming) {
    const existing = await db.query.battles.findFirst({
      where: eq(battles.id, stored.id),
      columns: { id: true, firstSeenAt: true },
    });

    const row = storedToRow(playerId, stored);
    if (existing) {
      await db
        .update(battles)
        .set({
          ...row,
          firstSeenAt: existing.firstSeenAt,
        })
        .where(eq(battles.id, stored.id));
      refreshed += 1;
    } else {
      await db.insert(battles).values(row);
      added += 1;
    }
    await replaceBattleCards(stored.id, stored.normalized);
  }

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(battles)
    .where(eq(battles.playerId, playerId));

  return { added, refreshed, total };
}

export async function loadBattlesFile(playerId: string, playerTag: string): Promise<BattlesFile> {
  const db = getDb();
  const rows = await db.query.battles.findMany({
    where: eq(battles.playerId, playerId),
    orderBy: [desc(battles.battleTimeIso)],
  });

  const latestUpdated = rows.reduce<Date | null>((max, row) => {
    if (!max || row.updatedAt > max) return row.updatedAt;
    return max;
  }, null);

  return {
    playerTag,
    updatedAt: (latestUpdated ?? new Date(0)).toISOString(),
    battleCount: rows.length,
    battles: rows.map(rowToStored),
  };
}

export async function countBattles(playerId: string): Promise<number> {
  const db = getDb();
  const [{ value }] = await db
    .select({ value: count() })
    .from(battles)
    .where(eq(battles.playerId, playerId));
  return value;
}

export async function listBattleIds(playerId: string): Promise<string[]> {
  const db = getDb();
  const rows = await db
    .select({ id: battles.id })
    .from(battles)
    .where(eq(battles.playerId, playerId))
    .orderBy(asc(battles.battleTimeIso));
  return rows.map((r) => r.id);
}

/** Idempotent bulk import used by data migration. */
export async function importBattlesIdempotent(
  playerId: string,
  storedBattles: StoredBattle[],
): Promise<{ inserted: number; skipped: number }> {
  const db = getDb();
  let inserted = 0;
  let skipped = 0;

  for (const stored of storedBattles) {
    const existing = await db.query.battles.findFirst({
      where: eq(battles.id, stored.id),
      columns: { id: true },
    });
    if (existing) {
      skipped += 1;
      continue;
    }
    await db.insert(battles).values(storedToRow(playerId, stored));
    await replaceBattleCards(stored.id, stored.normalized);
    inserted += 1;
  }

  return { inserted, skipped };
}
