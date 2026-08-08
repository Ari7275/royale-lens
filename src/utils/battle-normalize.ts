import type { Battle, BattlePlayer } from "../types/api.js";
import type { NormalizedBattle, NormalizedBattleSide } from "../types/storage.js";
import {
  averageElixir,
  deckIdentityKey,
  deckKey,
  deploymentKey,
  inferArchetype,
  normalizeDeckCardList,
  normalizeDeckCards,
} from "./deck.js";
import { resolveBattleOutcome } from "./outcome.js";

function sideFromPlayer(player: BattlePlayer | undefined): NormalizedBattleSide {
  const cards = player?.cards;
  const support = player?.supportCards;
  const cardNames = normalizeDeckCards(cards);
  const normalizedCards = normalizeDeckCardList(cards);
  const supportNormalized = normalizeDeckCardList(support);

  return {
    tag: player?.tag ?? null,
    name: player?.name && player.name !== "null" ? player.name : null,
    clanName: player?.clan && typeof player.clan === "object"
      ? ((player.clan as { name?: string }).name ?? null)
      : null,
    clanTag: player?.clan && typeof player.clan === "object"
      ? ((player.clan as { tag?: string }).tag ?? null)
      : null,
    crowns: typeof player?.crowns === "number" ? player.crowns : null,
    elixirLeaked: typeof player?.elixirLeaked === "number" ? player.elixirLeaked : null,
    startingTrophies:
      typeof player?.startingTrophies === "number" ? player.startingTrophies : null,
    trophyChange: typeof player?.trophyChange === "number" ? player.trophyChange : null,
    globalRank: typeof player?.globalRank === "number" ? player.globalRank : null,
    kingTowerHitPoints:
      typeof player?.kingTowerHitPoints === "number" ? player.kingTowerHitPoints : null,
    princessTowersHitPoints: Array.isArray(player?.princessTowersHitPoints)
      ? player.princessTowersHitPoints.filter((n): n is number => typeof n === "number")
      : null,
    cards: normalizedCards,
    cardNames,
    supportCards: supportNormalized,
    towerTroop: supportNormalized[0]?.name ?? null,
    deckKey: deckKey(cards),
    deckIdentityKey: deckIdentityKey(cards, support),
    deploymentKey: deploymentKey(cards),
    archetype: inferArchetype(cardNames),
    averageElixir: averageElixir(cards),
  };
}

function isCompetitiveType(type: string | undefined): boolean {
  return type === "pathOfLegend" || type === "PvP";
}

export function normalizeBattle(
  battle: Battle,
  meta: { id: string; battleTimeIso: string },
): NormalizedBattle {
  const team = battle.team?.[0];
  const opponent = battle.opponent?.[0];
  const outcome = resolveBattleOutcome(battle);
  const battleType = battle.type ?? "unknown";

  return {
    id: meta.id,
    battleTimeIso: meta.battleTimeIso,
    type: battleType,
    gameMode: battle.gameMode?.name ?? null,
    gameModeId: typeof battle.gameMode?.id === "number" ? battle.gameMode.id : null,
    deckSelection: battle.deckSelection ?? null,
    arena: battle.arena?.name ?? null,
    leagueNumber: typeof battle.leagueNumber === "number" ? battle.leagueNumber : null,
    isCompetitive: isCompetitiveType(battleType),
    isBoatBattle: battleType === "boatBattle",
    outcome,
    teamSize: battle.team?.length ?? 0,
    opponentSize: battle.opponent?.[0] ? (battle.opponent.length ?? 0) : 0,
    me: sideFromPlayer(team),
    opponent: sideFromPlayer(opponent),
    eventTag: typeof battle.eventTag === "string" ? battle.eventTag : null,
    tournamentTag: typeof battle.tournamentTag === "string" ? battle.tournamentTag : null,
    boatBattleSide: typeof battle.boatBattleSide === "string" ? battle.boatBattleSide : null,
    boatBattleWon: typeof battle.boatBattleWon === "boolean" ? battle.boatBattleWon : null,
  };
}
