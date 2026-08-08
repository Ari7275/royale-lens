/**
 * One-time (idempotent) import of legacy data/*.json into PostgreSQL.
 *
 * Usage:
 *   npm run db:migrate        # apply schema migrations first
 *   npm run db:migrate-data   # import JSON → Postgres
 */
import { config as loadDotenv } from "dotenv";
import { buildPersonalAnalytics } from "../analytics/personal.js";
import { deriveMetaStats } from "../analytics/meta-stats.js";
import { closeDb } from "../db/client.js";
import { saveAnalyticsSnapshot } from "../db/repos/analytics.js";
import { importBattlesIdempotent, loadBattlesFile } from "../db/repos/battles.js";
import { cardCount, upsertCardCatalog } from "../db/repos/cards.js";
import { loadLatestContextFile, saveContextSnapshot } from "../db/repos/context.js";
import { loadLatestMetaFile, saveMetaSample } from "../db/repos/meta.js";
import { getPlayerByTag, loadPlayerFile, upsertPlayer } from "../db/repos/players.js";
import { finishSyncRun, startSyncRun } from "../db/repos/sync-runs.js";
import type {
  BattlesFile,
  CardsFile,
  ContextFile,
  MetaFile,
  PersonalAnalytics,
  PlayerFile,
  StoredBattle,
} from "../types/storage.js";
import { normalizeBattle } from "../utils/battle-normalize.js";
import { readJsonFile } from "../utils/json-store.js";
import { DATA_FILES } from "../utils/paths.js";
import { buildPlayerSummary } from "../utils/player-summary.js";

loadDotenv();

function requireDatabaseUrl(): void {
  if (!process.env.DATABASE_URL?.trim()) {
    throw new Error("DATABASE_URL is required in .env");
  }
}

function ensureBattlesNormalized(file: BattlesFile): BattlesFile {
  return {
    ...file,
    battles: file.battles.map((stored: StoredBattle) => ({
      ...stored,
      normalized:
        stored.normalized ??
        normalizeBattle(stored.raw, {
          id: stored.id,
          battleTimeIso: stored.battleTimeIso,
        }),
    })),
  };
}

async function main(): Promise<void> {
  requireDatabaseUrl();
  const syncRunId = await startSyncRun("data_import");
  const stats: Record<string, unknown> = {};

  try {
    const playerFile = await readJsonFile<PlayerFile>(DATA_FILES.player);
    const battlesFileRaw = await readJsonFile<BattlesFile>(DATA_FILES.battles);
    const cardsFile = await readJsonFile<CardsFile>(DATA_FILES.cards);
    const contextFile = await readJsonFile<ContextFile>(DATA_FILES.context);
    const metaFile = await readJsonFile<MetaFile>(DATA_FILES.meta);
    const analyticsFile = await readJsonFile<PersonalAnalytics>(DATA_FILES.analytics);

    if (!playerFile && !battlesFileRaw && !cardsFile) {
      throw new Error(
        "No legacy JSON found under data/. Nothing to import. Run a sync after configuring DATABASE_URL, or place player/battles/cards JSON in data/.",
      );
    }

    let playerId: string | null = null;
    let playerTag: string | null = null;

    if (playerFile) {
      const ensured: PlayerFile = {
        ...playerFile,
        summary: playerFile.summary ?? buildPlayerSummary(playerFile.raw),
      };
      const result = await upsertPlayer(ensured, { syncRunId, markPrimary: true });
      playerId = result.playerId;
      playerTag = ensured.playerTag;
      stats.player = { tag: playerTag, playerId };
      console.log(`Imported player ${playerTag}`);
    } else if (battlesFileRaw?.playerTag) {
      playerTag = battlesFileRaw.playerTag;
      const existing = await getPlayerByTag(playerTag);
      if (existing) {
        playerId = existing.id;
      } else {
        const stub = {
          updatedAt: new Date().toISOString(),
          playerTag,
          raw: { tag: playerTag },
          summary: buildPlayerSummary({ tag: playerTag }),
        } as PlayerFile;
        const result = await upsertPlayer(stub, { syncRunId, markPrimary: true });
        playerId = result.playerId;
      }
      stats.player = { tag: playerTag, playerId, stub: !playerFile };
      console.log(`Using player ${playerTag} for battle import`);
    }

    if (battlesFileRaw && playerId) {
      const battlesFile = ensureBattlesNormalized(battlesFileRaw);
      const { inserted, skipped } = await importBattlesIdempotent(playerId, battlesFile.battles);
      stats.battles = {
        sourceCount: battlesFile.battles.length,
        inserted,
        skipped,
      };
      console.log(
        `Imported battles: inserted ${inserted}, skipped ${skipped} (source ${battlesFile.battles.length})`,
      );
    } else {
      console.log("Skipping battles (missing battles.json or player)");
    }

    if (cardsFile?.raw) {
      const before = await cardCount();
      const { count } = await upsertCardCatalog(cardsFile.raw);
      stats.cards = { upserted: count, before };
      console.log(`Imported card catalog: ${count} rows`);
    } else {
      console.log("Skipping cards (missing cards.json)");
    }

    if (contextFile && playerId) {
      const existing = await loadLatestContextFile(playerId, contextFile.playerTag);
      if (!existing || existing.updatedAt !== contextFile.updatedAt) {
        await saveContextSnapshot(playerId, contextFile, syncRunId);
        stats.context = { imported: true, updatedAt: contextFile.updatedAt };
        console.log("Imported context snapshot");
      } else {
        stats.context = { imported: false, reason: "already present" };
        console.log("Context snapshot already present — skipped");
      }
    } else {
      console.log("Skipping context (missing context.json or player)");
    }

    if (metaFile) {
      const existingMeta = await loadLatestMetaFile();
      const sameSample =
        existingMeta != null &&
        existingMeta.sampledPlayers.length === (metaFile.sampledPlayers?.length ?? 0) &&
        existingMeta.leaderboard.items.length === (metaFile.leaderboard?.items?.length ?? 0) &&
        existingMeta.leaderboardSource === metaFile.leaderboardSource;
      if (sameSample) {
        stats.meta = { imported: false, reason: "already present" };
        console.log("Meta sample already present — skipped");
      } else {
        const metaRunId = await startSyncRun("meta", playerTag);
        const derived =
          metaFile.derived ??
          deriveMetaStats(metaFile.sampledPlayers ?? [], metaFile.sampleSize ?? 0);
        await saveMetaSample({
          syncRunId: metaRunId,
          source: metaFile.leaderboardSource,
          preference: metaFile.leaderboardPreference ?? "pathOfLegend",
          capturedAt: new Date(metaFile.updatedAt),
          leaderboard: metaFile.leaderboard,
          sampledPlayers: metaFile.sampledPlayers ?? [],
          failedSamples: metaFile.failedSamples ?? [],
          sampleSizeRequested: metaFile.sampleSize ?? metaFile.sampledPlayers?.length ?? 0,
          derived,
        });
        await finishSyncRun(metaRunId, {
          status: "success",
          stats: {
            importedFromJson: true,
            sampleSizeFetched: metaFile.sampledPlayers?.length ?? 0,
            derived,
            leaderboardSource: metaFile.leaderboardSource,
            leaderboardPreference: metaFile.leaderboardPreference,
            failedSamples: metaFile.failedSamples ?? [],
            disclaimer: metaFile.disclaimer,
          },
        });
        stats.meta = {
          imported: true,
          samples: metaFile.sampledPlayers?.length ?? 0,
          leaderboard: metaFile.leaderboard?.items?.length ?? 0,
        };
        console.log(
          `Imported meta sample (${metaFile.sampledPlayers?.length ?? 0} players, ${metaFile.leaderboard?.items?.length ?? 0} leaderboard rows)`,
        );
      }
    } else {
      console.log("Skipping meta (missing meta.json)");
    }

    if (playerId && playerTag) {
      const battles = await loadBattlesFile(playerId, playerTag);
      const player = await loadPlayerFile(playerTag);
      if (battles.battles.length && player) {
        const analytics =
          analyticsFile ??
          buildPersonalAnalytics(battles, {
            apiCurrentWinLoseStreak: player.summary.currentWinLoseStreak,
          });
        // Prefer recomputing from imported battles so analytics matches DB history.
        const recomputed = buildPersonalAnalytics(battles, {
          apiCurrentWinLoseStreak: player.summary.currentWinLoseStreak,
        });
        await saveAnalyticsSnapshot(playerId, recomputed);
        stats.analytics = {
          games: recomputed.totalRecordedGames,
          fromLegacyFile: Boolean(analyticsFile),
        };
        console.log(`Stored analytics snapshot (${recomputed.totalRecordedGames} games)`);
        void analytics;
      }
    }

    await finishSyncRun(syncRunId, { status: "success", stats });
    console.log("Data migration complete.");
  } catch (error) {
    await finishSyncRun(syncRunId, {
      status: "error",
      errorMessage: error instanceof Error ? error.message : String(error),
      stats,
    });
    throw error;
  } finally {
    await closeDb();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
