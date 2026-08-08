import type { ClashRoyaleClient } from "../api/client.js";
import { ClashRoyaleApiError } from "../api/client.js";
import { fetchGlobalPlayerRankings, fetchPlayer } from "../api/endpoints.js";
import { deriveMetaStats, enrichSampledPlayer } from "../analytics/meta-stats.js";
import type { AppConfig } from "../config.js";
import type { MetaFile, SampledMetaPlayer } from "../types/storage.js";
import { mapWithConcurrency } from "../utils/concurrency.js";
import { writeJsonFile } from "../utils/json-store.js";
import { DATA_FILES } from "../utils/paths.js";

const META_DISCLAIMER =
  "This represents the locally sampled top-player dataset, not the complete Clash Royale meta.";

export async function syncMeta(client: ClashRoyaleClient, config: AppConfig): Promise<MetaFile> {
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
        // Lean sample: decks + ranked snapshot only (no full card collection / badges).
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

  const file: MetaFile = {
    updatedAt: new Date().toISOString(),
    leaderboardSource: source,
    leaderboardPreference: preference,
    disclaimer: META_DISCLAIMER,
    leaderboard: rankings,
    sampleSize,
    sampledPlayers,
    failedSamples,
    derived,
  };

  await writeJsonFile(DATA_FILES.meta, file);
  console.log(
    `Saved lean meta sample (${sampledPlayers.length} profiles, ${derived.commonlyUsedCards.length} cards) → ${DATA_FILES.meta}`,
  );
  return file;
}
