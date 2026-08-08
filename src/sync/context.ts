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
import type { ContextFile, PlayerFile } from "../types/storage.js";
import { readJsonFile, writeJsonFile } from "../utils/json-store.js";
import { DATA_FILES } from "../utils/paths.js";

function errorMessage(error: unknown): string {
  if (error instanceof ClashRoyaleApiError) return error.message;
  if (error instanceof Error) return error.message;
  return String(error);
}

export async function syncContext(
  client: ClashRoyaleClient,
  config: AppConfig,
): Promise<ContextFile> {
  console.log("Fetching dashboard context (chests, events, clan, leaderboards)...");
  const player = await readJsonFile<PlayerFile>(DATA_FILES.player);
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
        // River race may be inactive between seasons.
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

  await writeJsonFile(DATA_FILES.context, file);
  console.log(`Saved context → ${DATA_FILES.context}`);
  return file;
}
