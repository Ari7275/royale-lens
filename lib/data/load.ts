import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import type {
  BattlesFile,
  CardsFile,
  ContextFile,
  MetaFile,
  PersonalAnalytics,
  PlayerFile,
} from "@/lib/types/dashboard";

const DATA_DIR = path.join(process.cwd(), "data");

async function readJson<T>(filename: string): Promise<T | null> {
  try {
    const raw = await readFile(path.join(DATA_DIR, filename), "utf8");
    return JSON.parse(raw) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export const loadPlayer = cache(async () => readJson<PlayerFile>("player.json"));
export const loadBattles = cache(async () => readJson<BattlesFile>("battles.json"));
export const loadCards = cache(async () => readJson<CardsFile>("cards.json"));
export const loadMeta = cache(async () => readJson<MetaFile>("meta.json"));
export const loadAnalytics = cache(async () => readJson<PersonalAnalytics>("analytics.json"));
export const loadContext = cache(async () => readJson<ContextFile>("context.json"));

export const loadDashboardBundle = cache(async () => {
  const [player, battles, cards, meta, analytics, context] = await Promise.all([
    loadPlayer(),
    loadBattles(),
    loadCards(),
    loadMeta(),
    loadAnalytics(),
    loadContext(),
  ]);
  return { player, battles, cards, meta, analytics, context };
});

export type CardLookup = {
  imageUrl: string | null;
  elixirCost: number | null;
  rarity: string | null;
  id: number | null;
};

export function cardLookupFromCatalog(cards: CardsFile | null) {
  const byNameMap = cards?.index?.byName ?? {};
  return {
    byName: (name: string): CardLookup => {
      const hit = byNameMap[name];
      return {
        imageUrl: hit?.imageUrl ?? null,
        elixirCost: hit?.elixirCost ?? null,
        rarity: hit?.rarity ?? null,
        id: hit?.id ?? null,
      };
    },
  };
}
