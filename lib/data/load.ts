import { cache } from "react";
import { buildPersonalAnalytics } from "@/src/analytics/personal";
import { getDb } from "@/src/db/client";
import { loadLatestAnalytics } from "@/src/db/repos/analytics";
import { loadBattlesFile } from "@/src/db/repos/battles";
import { loadCardsFile } from "@/src/db/repos/cards";
import { loadLatestContextFile } from "@/src/db/repos/context";
import { loadLatestMetaFile } from "@/src/db/repos/meta";
import { getPrimaryPlayer, loadPlayerFile } from "@/src/db/repos/players";
import type {
  BattlesFile,
  CardsFile,
  ContextFile,
  MetaFile,
  PersonalAnalytics,
  PlayerFile,
} from "@/lib/types/dashboard";

async function resolvePrimary() {
  // Ensure the DB client is constructed in the Next server runtime.
  getDb();
  return getPrimaryPlayer();
}

export const loadPlayer = cache(async (): Promise<PlayerFile | null> => {
  const primary = await resolvePrimary();
  if (!primary) return null;
  return loadPlayerFile(primary.tag);
});

export const loadBattles = cache(async (): Promise<BattlesFile | null> => {
  const primary = await resolvePrimary();
  if (!primary) return null;
  return loadBattlesFile(primary.id, primary.tag);
});

export const loadCards = cache(async (): Promise<CardsFile | null> => loadCardsFile());

export const loadMeta = cache(async (): Promise<MetaFile | null> => loadLatestMetaFile());

export const loadContext = cache(async (): Promise<ContextFile | null> => {
  const primary = await resolvePrimary();
  if (!primary) return null;
  return loadLatestContextFile(primary.id, primary.tag);
});

export const loadAnalytics = cache(async (): Promise<PersonalAnalytics | null> => {
  const primary = await resolvePrimary();
  if (!primary) return null;

  const existing = await loadLatestAnalytics(primary.id);
  if (existing) return existing;

  const battles = await loadBattlesFile(primary.id, primary.tag);
  if (!battles.battles.length) return null;
  const player = await loadPlayerFile(primary.tag);
  return buildPersonalAnalytics(battles, {
    apiCurrentWinLoseStreak: player?.summary.currentWinLoseStreak ?? null,
  });
});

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
