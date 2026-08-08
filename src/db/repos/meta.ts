import { desc, eq, inArray } from "drizzle-orm";
import type { RankingList } from "../../types/api.js";
import type { MetaDerived, MetaFile, SampledMetaPlayer } from "../../types/storage.js";
import { deriveMetaStats } from "../../analytics/meta-stats.js";
import { getDb } from "../client.js";
import { leaderboardSnapshots, metaObservations, metaPlayers, syncRuns } from "../schema.js";

const META_DISCLAIMER =
  "This represents the locally sampled top-player dataset, not the complete Clash Royale meta.";

export async function saveMetaSample(input: {
  syncRunId: string;
  source: "trophy" | "pathOfLegend";
  preference: "trophy" | "pathOfLegend" | "auto";
  capturedAt: Date;
  leaderboard: RankingList;
  sampledPlayers: SampledMetaPlayer[];
  failedSamples: MetaFile["failedSamples"];
  sampleSizeRequested: number;
  derived: MetaDerived;
}): Promise<void> {
  const db = getDb();
  const capturedAt = input.capturedAt;

  for (const [index, item] of input.leaderboard.items.entries()) {
    await db.insert(leaderboardSnapshots).values({
      syncRunId: input.syncRunId,
      source: input.source,
      capturedAt,
      rank: item.rank ?? index + 1,
      playerTag: item.tag,
      playerName: item.name && item.name !== "null" ? item.name : null,
      trophies: item.trophies ?? null,
      eloRating: item.eloRating ?? null,
      clanName: item.clan?.name ?? null,
      raw: item as unknown as Record<string, unknown>,
    });
  }

  for (const sample of input.sampledPlayers) {
    await db
      .insert(metaPlayers)
      .values({
        tag: sample.tag,
        name: sample.name ?? null,
        lastSeenAt: new Date(sample.fetchedAt),
      })
      .onConflictDoUpdate({
        target: metaPlayers.tag,
        set: {
          name: sample.name ?? null,
          lastSeenAt: new Date(sample.fetchedAt),
        },
      });

    const towerTroop = sample.currentDeckSupportCards?.[0]?.name ?? null;
    const cardNames =
      sample.currentDeck?.map((c) => c.name).filter((n): n is string => typeof n === "string") ??
      [];

    await db.insert(metaObservations).values({
      syncRunId: input.syncRunId,
      playerTag: sample.tag,
      capturedAt: new Date(sample.fetchedAt),
      rank: sample.rank ?? null,
      trophies: sample.trophies ?? null,
      eloRating: sample.eloRating ?? null,
      deckKey: sample.deckKey,
      deckIdentityKey: sample.deckIdentityKey,
      archetype: sample.archetype,
      averageElixir: sample.averageElixir,
      towerTroop,
      cardNames,
      cards: (sample.currentDeck ?? []) as unknown[],
      supportCards: (sample.currentDeckSupportCards ?? []) as unknown[],
      pathOfLegend: sample.pathOfLegend as unknown as Record<string, unknown>,
    });
  }

  await db
    .update(syncRuns)
    .set({
      stats: {
        leaderboardSource: input.source,
        leaderboardPreference: input.preference,
        disclaimer: META_DISCLAIMER,
        sampleSizeRequested: input.sampleSizeRequested,
        sampleSizeFetched: input.sampledPlayers.length,
        failedSamples: input.failedSamples,
        leaderboardCount: input.leaderboard.items.length,
        derived: input.derived,
      },
    })
    .where(eq(syncRuns.id, input.syncRunId));
}

function observationToSampled(
  obs: typeof metaObservations.$inferSelect,
  name: string | null | undefined,
): SampledMetaPlayer {
  return {
    tag: obs.playerTag,
    rank: obs.rank ?? undefined,
    trophies: obs.trophies ?? undefined,
    eloRating: obs.eloRating ?? undefined,
    name: name ?? undefined,
    fetchedAt: obs.capturedAt.toISOString(),
    currentDeck: obs.cards as SampledMetaPlayer["currentDeck"],
    currentDeckSupportCards: obs.supportCards as SampledMetaPlayer["currentDeckSupportCards"],
    deckKey: obs.deckKey,
    deckIdentityKey: obs.deckIdentityKey,
    archetype: obs.archetype,
    averageElixir: obs.averageElixir,
    pathOfLegend: obs.pathOfLegend as SampledMetaPlayer["pathOfLegend"],
  };
}

export async function loadLatestMetaFile(): Promise<MetaFile | null> {
  const db = getDb();
  const run = await db.query.syncRuns.findFirst({
    where: eq(syncRuns.syncType, "meta"),
    orderBy: [desc(syncRuns.startedAt)],
  });
  if (!run || run.status === "error") {
    // Also accept data_import meta embedded in full/import runs via latest observations.
  }

  const latestObs = await db.query.metaObservations.findFirst({
    orderBy: [desc(metaObservations.capturedAt)],
  });
  if (!latestObs) return null;

  const syncRunId = latestObs.syncRunId;
  const metaRun =
    (await db.query.syncRuns.findFirst({ where: eq(syncRuns.id, syncRunId) })) ?? run;
  if (!metaRun) return null;

  const observations = await db.query.metaObservations.findMany({
    where: eq(metaObservations.syncRunId, syncRunId),
    orderBy: [desc(metaObservations.rank)],
  });

  const playerTags = [...new Set(observations.map((o) => o.playerTag))];
  const playerRows = playerTags.length
    ? await db.select().from(metaPlayers).where(inArray(metaPlayers.tag, playerTags))
    : [];
  const nameByTag = new Map(playerRows.map((p) => [p.tag, p.name]));

  const sampledPlayers = observations.map((obs) =>
    observationToSampled(obs, nameByTag.get(obs.playerTag)),
  );

  const leaderboardRows = await db.query.leaderboardSnapshots.findMany({
    where: eq(leaderboardSnapshots.syncRunId, syncRunId),
    orderBy: [desc(leaderboardSnapshots.rank)],
  });
  // rank ascending for display
  leaderboardRows.sort((a, b) => a.rank - b.rank);

  const stats = (metaRun.stats ?? {}) as Record<string, unknown>;
  const source =
    (stats.leaderboardSource as MetaFile["leaderboardSource"] | undefined) ??
    (leaderboardRows[0]?.source as MetaFile["leaderboardSource"] | undefined) ??
    "pathOfLegend";
  const preference =
    (stats.leaderboardPreference as MetaFile["leaderboardPreference"] | undefined) ?? "pathOfLegend";
  const failedSamples =
    (stats.failedSamples as MetaFile["failedSamples"] | undefined) ?? [];
  const sampleSizeRequested =
    (stats.sampleSizeRequested as number | undefined) ?? sampledPlayers.length;
  const derived =
    (stats.derived as MetaDerived | undefined) ??
    deriveMetaStats(sampledPlayers, sampleSizeRequested);

  const leaderboard: RankingList = {
    items: leaderboardRows.map((row) => {
      const raw = (row.raw ?? {}) as Record<string, unknown>;
      return {
        tag: row.playerTag,
        name: row.playerName ?? (typeof raw.name === "string" ? raw.name : "unknown"),
        rank: row.rank,
        trophies: row.trophies ?? undefined,
        eloRating: row.eloRating ?? undefined,
        clan: row.clanName
          ? { name: row.clanName }
          : ((raw.clan as RankingList["items"][number]["clan"]) ?? undefined),
      };
    }),
  };

  return {
    updatedAt: metaRun.finishedAt?.toISOString() ?? metaRun.startedAt.toISOString(),
    leaderboardSource: source,
    leaderboardPreference: preference,
    disclaimer: (stats.disclaimer as string | undefined) ?? META_DISCLAIMER,
    leaderboard,
    sampleSize: sampleSizeRequested,
    sampledPlayers,
    failedSamples,
    derived,
  };
}
