import type { ClashRoyaleClient } from "../api/client.js";
import { ClashRoyaleApiError } from "../api/client.js";
import {
  fetchClan,
  fetchCurrentRiverRace,
  fetchEvents,
  fetchLeaderboards,
  fetchUpcomingChests,
} from "../api/endpoints.js";
import type { AppConfig } from "../config.js";
import { saveContextSnapshot } from "../db/repos/context.js";
import { getPlayerByTag, loadPlayerFile } from "../db/repos/players.js";
import { finishSyncRun, startSyncRun } from "../db/repos/sync-runs.js";
import type { ContextFile } from "../types/storage.js";

function errorMessage(error: unknown): string {
  if (error instanceof ClashRoyaleApiError) return error.message;
  if (error instanceof Error) return error.message;
  return String(error);
}

export async function syncContext(
  client: ClashRoyaleClient,
  config: AppConfig,
  options?: { syncRunId?: string },
): Promise<ContextFile> {
  const syncRunId = options?.syncRunId ?? (await startSyncRun("context", config.CR_PLAYER_TAG));
  const ownsRun = !options?.syncRunId;

  try {
    console.log("Fetching dashboard context (chests, events, clan, leaderboards)...");
    const player = await loadPlayerFile(config.CR_PLAYER_TAG);
    const playerRow = await getPlayerByTag(config.CR_PLAYER_TAG);
    if (!playerRow) {
      throw new Error("Player not found in database — run sync:player first");
    }

    const clanTag = player?.raw.clan?.tag ?? player?.summary.clan?.tag ?? null;
    const now = new Date().toISOString();

    const file: ContextFile = {
      updatedAt: now,
      playerTag: config.CR_PLAYER_TAG,
      upcomingChests: { fetchedAt: null, items: [], error: null },
      events: { fetchedAt: null, items: [], error: null },
      clan: {
        fetchedAt: null,
        tag: clanTag,
        profile: null,
        currentRiverRace: null,
        error: null,
      },
      leaderboards: { fetchedAt: null, items: [], error: null },
    };

    try {
      file.upcomingChests.items = await fetchUpcomingChests(client, config.CR_PLAYER_TAG);
      file.upcomingChests.fetchedAt = now;
    } catch (error) {
      file.upcomingChests.error = errorMessage(error);
      console.warn(`  Chests: ${file.upcomingChests.error}`);
    }

    try {
      file.events.items = await fetchEvents(client);
      file.events.fetchedAt = now;
    } catch (error) {
      file.events.error = errorMessage(error);
      console.warn(`  Events: ${file.events.error}`);
    }

    try {
      file.leaderboards.items = await fetchLeaderboards(client);
      file.leaderboards.fetchedAt = now;
    } catch (error) {
      file.leaderboards.error = errorMessage(error);
      console.warn(`  Leaderboards: ${file.leaderboards.error}`);
    }

    if (clanTag) {
      try {
        file.clan.profile = await fetchClan(client, clanTag);
        try {
          file.clan.currentRiverRace = await fetchCurrentRiverRace(client, clanTag);
        } catch (error) {
          file.clan.error = `River race: ${errorMessage(error)}`;
        }
        file.clan.fetchedAt = now;
      } catch (error) {
        file.clan.error = errorMessage(error);
        console.warn(`  Clan: ${file.clan.error}`);
      }
    } else {
      file.clan.error = "Player has no clan tag in profile";
    }

    await saveContextSnapshot(playerRow.id, file, syncRunId);
    console.log("Saved context → PostgreSQL");
    if (ownsRun) {
      await finishSyncRun(syncRunId, {
        status: "success",
        stats: {
          chests: file.upcomingChests.items.length,
          events: file.events.items.length,
          leaderboards: file.leaderboards.items.length,
          hasClan: Boolean(clanTag),
        },
      });
    }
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
