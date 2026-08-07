import { createHash } from "node:crypto";
import type { Battle } from "../types/api.js";

function participantTags(battle: Battle): string[] {
  const tags = [...(battle.team ?? []), ...(battle.opponent ?? [])]
    .map((player) => player.tag?.toUpperCase())
    .filter((tag): tag is string => Boolean(tag))
    .sort((a, b) => a.localeCompare(b));
  return tags;
}

/**
 * Deterministic battle identity from stable battle properties.
 * battleTime + sorted participant tags uniquely identifies a match in practice.
 */
export function createBattleId(battle: Battle): string {
  const tags = participantTags(battle);
  const mode = battle.gameMode?.id ?? battle.gameMode?.name ?? "";
  const type = battle.type ?? "";
  const material = [battle.battleTime, type, String(mode), ...tags].join("|");
  return createHash("sha256").update(material).digest("hex").slice(0, 24);
}
