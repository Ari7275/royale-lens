import type { Battle } from "../types/api.js";

export type BattleOutcome = "win" | "loss" | "draw" | "unknown";

export function resolveBattleOutcome(battle: Battle): BattleOutcome {
  if (typeof battle.boatBattleWon === "boolean") {
    return battle.boatBattleWon ? "win" : "loss";
  }

  const self = battle.team?.[0];
  const foe = battle.opponent?.[0];
  if (!self) {
    return "unknown";
  }

  if (typeof self.trophyChange === "number") {
    if (self.trophyChange > 0) return "win";
    if (self.trophyChange < 0) return "loss";
    return "draw";
  }

  if (typeof self.crowns === "number" && typeof foe?.crowns === "number") {
    if (self.crowns > foe.crowns) return "win";
    if (self.crowns < foe.crowns) return "loss";
    return "draw";
  }

  return "unknown";
}
