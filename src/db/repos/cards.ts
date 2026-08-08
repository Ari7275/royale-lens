import { eq } from "drizzle-orm";
import type { CardsResponse } from "../../types/api.js";
import type { CardsFile } from "../../types/storage.js";
import { getDb } from "../client.js";
import { cards } from "../schema.js";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function extractIconUrls(card: Record<string, unknown>): {
  medium: string | null;
  evolution: string | null;
  hero: string | null;
} {
  const iconUrls = asRecord(card.iconUrls);
  return {
    medium: typeof iconUrls.medium === "string" ? iconUrls.medium : null,
    evolution: typeof iconUrls.evolutionMedium === "string" ? iconUrls.evolutionMedium : null,
    hero: typeof iconUrls.heroMedium === "string" ? iconUrls.heroMedium : null,
  };
}

export async function upsertCardCatalog(raw: CardsResponse): Promise<{ count: number }> {
  const db = getDb();
  const now = new Date();
  const entries = [
    ...raw.items.map((card) => ({ card: asRecord(card), isSupport: false })),
    ...raw.supportItems.map((card) => ({ card: asRecord(card), isSupport: true })),
  ];

  let count = 0;
  for (const { card, isSupport } of entries) {
    if (typeof card.id !== "number") continue;
    const icons = extractIconUrls(card);
    const name = typeof card.name === "string" ? card.name : `Card#${card.id}`;
    await db
      .insert(cards)
      .values({
        id: card.id,
        name,
        rarity: typeof card.rarity === "string" ? card.rarity : null,
        elixirCost: typeof card.elixirCost === "number" ? card.elixirCost : null,
        maxLevel: typeof card.maxLevel === "number" ? card.maxLevel : null,
        maxEvolutionLevel:
          typeof card.maxEvolutionLevel === "number" ? card.maxEvolutionLevel : null,
        iconUrlMedium: icons.medium,
        iconUrlEvolution: icons.evolution,
        iconUrlHero: icons.hero,
        isSupport,
        raw: card,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: cards.id,
        set: {
          name,
          rarity: typeof card.rarity === "string" ? card.rarity : null,
          elixirCost: typeof card.elixirCost === "number" ? card.elixirCost : null,
          maxLevel: typeof card.maxLevel === "number" ? card.maxLevel : null,
          maxEvolutionLevel:
            typeof card.maxEvolutionLevel === "number" ? card.maxEvolutionLevel : null,
          iconUrlMedium: icons.medium,
          iconUrlEvolution: icons.evolution,
          iconUrlHero: icons.hero,
          isSupport,
          raw: card,
          updatedAt: now,
        },
      });
    count += 1;
  }

  return { count };
}

export function buildCardsFileFromRows(
  rows: Array<typeof cards.$inferSelect>,
): CardsFile {
  const items: Record<string, unknown>[] = [];
  const supportItems: Record<string, unknown>[] = [];
  const byId: CardsFile["index"]["byId"] = {};
  const byName: CardsFile["index"]["byName"] = {};

  let latestUpdated = new Date(0);
  for (const row of rows) {
    if (row.updatedAt > latestUpdated) latestUpdated = row.updatedAt;
    const raw = row.raw ?? {
      id: row.id,
      name: row.name,
      rarity: row.rarity,
      elixirCost: row.elixirCost,
      maxLevel: row.maxLevel,
      maxEvolutionLevel: row.maxEvolutionLevel,
      iconUrls: {
        medium: row.iconUrlMedium,
        evolutionMedium: row.iconUrlEvolution,
        heroMedium: row.iconUrlHero,
      },
    };

    if (row.isSupport) supportItems.push(raw);
    else items.push(raw);

    byId[String(row.id)] = {
      name: row.name,
      imageUrl: row.iconUrlMedium,
      elixirCost: row.elixirCost,
      rarity: row.rarity,
    };
    byName[row.name] = {
      id: row.id,
      imageUrl: row.iconUrlMedium,
      elixirCost: row.elixirCost,
      rarity: row.rarity,
    };
  }

  return {
    updatedAt: latestUpdated.toISOString(),
    raw: { items, supportItems },
    index: { byId, byName },
  };
}

export async function loadCardsFile(): Promise<CardsFile | null> {
  const db = getDb();
  const rows = await db.select().from(cards);
  if (!rows.length) return null;
  return buildCardsFileFromRows(rows);
}

export async function getCardUpdatedAt(): Promise<string | null> {
  const db = getDb();
  const row = await db.query.cards.findFirst({
    orderBy: (t, { desc }) => [desc(t.updatedAt)],
    columns: { updatedAt: true },
  });
  return row?.updatedAt.toISOString() ?? null;
}

export async function cardCount(): Promise<number> {
  const db = getDb();
  const rows = await db.select({ id: cards.id }).from(cards);
  return rows.length;
}

export async function hasCard(id: number): Promise<boolean> {
  const db = getDb();
  const row = await db.query.cards.findFirst({
    where: eq(cards.id, id),
    columns: { id: true },
  });
  return Boolean(row);
}
