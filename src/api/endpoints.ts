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

export async function fetchGlobalPlayerRankings(
  client: ClashRoyaleClient,
  limit: number,
): Promise<{ source: "trophy" | "pathOfLegend"; rankings: RankingList }> {
  const trophy = rankingListSchema.parse(
    await client.getJson<unknown>("/locations/global/rankings/players", { limit }),
  );

  if (trophy.items.length > 0) {
    return { source: "trophy", rankings: trophy };
  }

  // Global trophy rankings can be empty early in a season; Path of Legend is usually populated.
  const pathOfLegend = rankingListSchema.parse(
    await client.getJson<unknown>("/locations/global/pathoflegend/players", { limit }),
  );
  return { source: "pathOfLegend", rankings: pathOfLegend };
}
