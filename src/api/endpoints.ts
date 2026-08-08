import {
  battleSchema,
  cardsResponseSchema,
  playerSchema,
  rankingListSchema,
  type Battle,
  type CardsResponse,
  type Player,
  type RankingList,
} from "../types/api.js";
import type { ClashRoyaleClient } from "./client.js";

export function encodeTag(tag: string): string {
  const normalized = tag.startsWith("#") ? tag : `#${tag}`;
  return encodeURIComponent(normalized.toUpperCase());
}

export async function fetchPlayer(client: ClashRoyaleClient, playerTag: string): Promise<Player> {
  const raw = await client.getJson<unknown>(`/players/${encodeTag(playerTag)}`);
  return playerSchema.parse(raw);
}

export async function fetchBattleLog(
  client: ClashRoyaleClient,
  playerTag: string,
): Promise<Battle[]> {
  const raw = await client.getJson<unknown>(`/players/${encodeTag(playerTag)}/battlelog`);
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected battlelog response: expected a JSON array");
  }
  return raw.map((entry, index) => {
    const parsed = battleSchema.safeParse(entry);
    if (!parsed.success) {
      throw new Error(`Invalid battle at index ${index}: ${parsed.error.message}`);
    }
    return parsed.data;
  });
}

export async function fetchCards(client: ClashRoyaleClient): Promise<CardsResponse> {
  const raw = await client.getJson<unknown>("/cards");
  return cardsResponseSchema.parse(raw);
}

export async function fetchUpcomingChests(
  client: ClashRoyaleClient,
  playerTag: string,
): Promise<Array<{ index: number; name: string }>> {
  const raw = await client.getJson<{ items?: Array<{ index?: number; name?: string }> }>(
    `/players/${encodeTag(playerTag)}/upcomingchests`,
  );
  return (raw.items ?? [])
    .filter((item): item is { index: number; name: string } =>
      typeof item.index === "number" && typeof item.name === "string",
    );
}

export async function fetchEvents(client: ClashRoyaleClient): Promise<unknown[]> {
  const raw = await client.getJson<unknown>("/events");
  return Array.isArray(raw) ? raw : [];
}

export async function fetchClan(client: ClashRoyaleClient, clanTag: string): Promise<unknown> {
  return client.getJson<unknown>(`/clans/${encodeTag(clanTag)}`);
}

export async function fetchCurrentRiverRace(
  client: ClashRoyaleClient,
  clanTag: string,
): Promise<unknown> {
  return client.getJson<unknown>(`/clans/${encodeTag(clanTag)}/currentriverrace`);
}

export async function fetchLeaderboards(
  client: ClashRoyaleClient,
): Promise<Array<{ id: number; name: string }>> {
  const raw = await client.getJson<{ items?: Array<{ id?: number; name?: string }> }>(
    "/leaderboards",
  );
  return (raw.items ?? []).filter(
    (item): item is { id: number; name: string } =>
      typeof item.id === "number" && typeof item.name === "string",
  );
}

export type LeaderboardSource = "trophy" | "pathOfLegend";

export async function fetchGlobalPlayerRankings(
  client: ClashRoyaleClient,
  limit: number,
  preference: "trophy" | "pathOfLegend" | "auto" = "pathOfLegend",
): Promise<{ source: LeaderboardSource; rankings: RankingList }> {
  const fetchTrophy = async () =>
    rankingListSchema.parse(
      await client.getJson<unknown>("/locations/global/rankings/players", { limit }),
    );
  const fetchPol = async () =>
    rankingListSchema.parse(
      await client.getJson<unknown>("/locations/global/pathoflegend/players", { limit }),
    );

  if (preference === "trophy") {
    const trophy = await fetchTrophy();
    if (trophy.items.length > 0) return { source: "trophy", rankings: trophy };
    return { source: "pathOfLegend", rankings: await fetchPol() };
  }

  if (preference === "pathOfLegend") {
    const pol = await fetchPol();
    if (pol.items.length > 0) return { source: "pathOfLegend", rankings: pol };
    return { source: "trophy", rankings: await fetchTrophy() };
  }

  // auto: prefer Ranked/PoL for competitive meta, fall back to trophy road
  const pol = await fetchPol();
  if (pol.items.length > 0) return { source: "pathOfLegend", rankings: pol };
  return { source: "trophy", rankings: await fetchTrophy() };
}
