import type { ClashRoyaleClient } from "../api/client.js";
import { ClashRoyaleApiError } from "../api/client.js";
import { fetchGlobalPlayerRankings, fetchPlayer } from "../api/endpoints.js";
import { deriveMetaStats, enrichSampledPlayer } from "../analytics/meta-stats.js";
import type { AppConfig } from "../config.js";
import { loadLatestMetaFile, saveMetaSample } from "../db/repos/meta.js";
import { finishSyncRun, startSyncRun } from "../db/repos/sync-runs.js";
import type { MetaFile, SampledMetaPlayer } from "../types/storage.js";
import { mapWithConcurrency } from "../utils/concurrency.js";

export async function syncMeta(
  client: ClashRoyaleClient,
  config: AppConfig,
  options?: { syncRunId?: string },
): Promise<MetaFile> {
  const syncRunId = options?.syncRunId ?? (await startSyncRun("meta"));
  const ownsRun = !options?.syncRunId;

  try {
    const sampleSize = config.META_PLAYER_SAMPLE_SIZE;
    const preference = config.META_LEADERBOARD_SOURCE;
    console.log(
      `Fetching global rankings (sample size ${sampleSize}, preference ${preference})...`,
    );

    const { source, rankings } = await fetchGlobalPlayerRankings(client, sampleSize, preference);
    console.log(`Leaderboard source: ${source} (${rankings.items.length} entries)`);

    const targets = rankings.items.slice(0, sampleSize);
    const failedSamples: MetaFile["failedSamples"] = [];

    console.log(
      `Sampling ${targets.length} top players with concurrency ${config.META_CONCURRENCY}...`,
    );

    const sampled = await mapWithConcurrency(
      targets,
      config.META_CONCURRENCY,
      async (entry): Promise<SampledMetaPlayer | null> => {
        try {
          const player = await fetchPlayer(client, entry.tag);
          return enrichSampledPlayer({
            tag: player.tag,
            rank: entry.rank,
            trophies: entry.trophies ?? player.trophies,
            eloRating: entry.eloRating,
            name: player.name && player.name !== "null" ? player.name : entry.name,
            fetchedAt: new Date().toISOString(),
            currentDeck: player.currentDeck,
            currentDeckSupportCards: player.currentDeckSupportCards,
            pathOfLegend: player.currentPathOfLegendSeasonResult ?? null,
          });
        } catch (error) {
          const message =
            error instanceof ClashRoyaleApiError
              ? error.message
              : error instanceof Error
                ? error.message
                : String(error);
          failedSamples.push({ tag: entry.tag, rank: entry.rank, error: message });
          console.warn(`  Failed sample ${entry.tag}: ${message}`);
          return null;
        }
      },
    );

    const sampledPlayers = sampled.filter((player): player is SampledMetaPlayer => player != null);
    const derived = deriveMetaStats(sampledPlayers, sampleSize);
    const capturedAt = new Date();

    // Meta rows are always keyed to a dedicated meta sync_run so nested full-sync
    // does not collide with other stage stats on the parent run.
    const metaRunId = ownsRun ? syncRunId : await startSyncRun("meta", config.CR_PLAYER_TAG);

    await saveMetaSample({
      syncRunId: metaRunId,
      source,
      preference,
      capturedAt,
      leaderboard: rankings,
      sampledPlayers,
      failedSamples,
      sampleSizeRequested: sampleSize,
      derived,
    });

    await finishSyncRun(metaRunId, {
      status: "success",
      stats: {
        leaderboardSource: source,
        leaderboardPreference: preference,
        sampleSizeRequested: sampleSize,
        sampleSizeFetched: sampledPlayers.length,
        failedSamples,
        leaderboardCount: rankings.items.length,
        derived,
        parentSyncRunId: ownsRun ? null : syncRunId,
      },
    });

    const file = await loadLatestMetaFile();
    if (!file) throw new Error("Meta sample saved but could not be reloaded");

    console.log(
      `Saved lean meta sample (${sampledPlayers.length} profiles, ${derived.commonlyUsedCards.length} cards) → PostgreSQL`,
    );
    return file;
  } catch (error) {
    if (ownsRun) {
      await finishSyncRun(syncRunId, {
        status: "error",
        errorMessage: error instanceof Error ? error.message : String(error),
      });
    }
    throw error;
  }
}
