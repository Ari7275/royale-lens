import type { Player } from "../types/api.js";
import type { PlayerSummary } from "../types/storage.js";
import {
  averageElixir,
  deckIdentityKey,
  inferArchetype,
  normalizeDeckCardList,
  normalizeDeckCards,
} from "./deck.js";

function displayName(name: string | undefined | null): string | null {
  if (name == null || name === "" || name === "null") return null;
  return name;
}

export function buildPlayerSummary(player: Player): PlayerSummary {
  const deckCards = normalizeDeckCardList(player.currentDeck);
  const support = normalizeDeckCardList(player.currentDeckSupportCards);
  const cardNames = normalizeDeckCards(player.currentDeck);

  const sideModeProgress: PlayerSummary["sideModeProgress"] = [];
  const progress = player.progress;
  if (progress && typeof progress === "object") {
    for (const [key, value] of Object.entries(progress)) {
      if (!value || typeof value !== "object") continue;
      const entry = value as {
        arena?: { name?: string };
        trophies?: number;
        bestTrophies?: number;
      };
      sideModeProgress.push({
        key: key === "" ? "(default)" : key,
        arena: entry.arena?.name ?? null,
        trophies: typeof entry.trophies === "number" ? entry.trophies : null,
        bestTrophies: typeof entry.bestTrophies === "number" ? entry.bestTrophies : null,
      });
    }
  }

  return {
    tag: player.tag,
    name: displayName(player.name),
    clan: player.clan
      ? {
          tag: player.clan.tag,
          name: player.clan.name,
          badgeId: player.clan.badgeId,
        }
      : null,
    role: typeof player.role === "string" ? player.role : null,
    trophies: typeof player.trophies === "number" ? player.trophies : null,
    bestTrophies: typeof player.bestTrophies === "number" ? player.bestTrophies : null,
    arena: player.arena?.name ?? null,
    wins: typeof player.wins === "number" ? player.wins : null,
    losses: typeof player.losses === "number" ? player.losses : null,
    battleCount: typeof player.battleCount === "number" ? player.battleCount : null,
    threeCrownWins: typeof player.threeCrownWins === "number" ? player.threeCrownWins : null,
    currentWinLoseStreak:
      typeof player.currentWinLoseStreak === "number" ? player.currentWinLoseStreak : null,
    collectionLevel:
      typeof player.collectionLevel === "number" ? player.collectionLevel : null,
    legacyTrophyRoadHighScore:
      typeof player.legacyTrophyRoadHighScore === "number"
        ? player.legacyTrophyRoadHighScore
        : null,
    currentDeck: deckCards,
    towerTroop: support[0]?.name ?? null,
    currentDeckAverageElixir: averageElixir(player.currentDeck),
    currentDeckArchetype: inferArchetype(cardNames),
    currentDeckIdentityKey: deckIdentityKey(player.currentDeck, player.currentDeckSupportCards),
    favouriteCard: player.currentFavouriteCard
      ? player.currentFavouriteCard.name ?? null
      : null,
    pathOfLegend: {
      current: player.currentPathOfLegendSeasonResult ?? null,
      last: player.lastPathOfLegendSeasonResult ?? null,
      best: player.bestPathOfLegendSeasonResult ?? null,
    },
    leagueStatistics: player.leagueStatistics,
    sideModeProgress,
    challengeMaxWins:
      typeof player.challengeMaxWins === "number" ? player.challengeMaxWins : null,
    totalDonations: typeof player.totalDonations === "number" ? player.totalDonations : null,
  };
}
