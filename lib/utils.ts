import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPct(rate: number | null | undefined, digits = 1): string {
  if (rate == null || Number.isNaN(rate)) return "—";
  return `${(rate * 100).toFixed(digits)}%`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = date.getTime() - Date.now();
  const abs = Math.abs(diffMs);
  const minutes = Math.round(abs / 60000);
  const hours = Math.round(abs / 3600000);
  const days = Math.round(abs / 86400000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (minutes < 60) return rtf.format(Math.sign(diffMs) * minutes, "minute");
  if (hours < 48) return rtf.format(Math.sign(diffMs) * hours, "hour");
  return rtf.format(Math.sign(diffMs) * days, "day");
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function displayPlayerName(name: string | null | undefined, tag?: string | null): string {
  if (name && name !== "null") return name;
  return tag ?? "Unknown player";
}

const BATTLE_MODE_ALIASES: Record<string, string> = {
  pathOfLegend: "Ranked",
  PvP: "Trophy Road",
  boatBattle: "Boat Battle",
  clanMate: "Clan Mate",
  challenge: "Challenge",
  tournament: "Tournament",
  casual1v1: "Casual 1v1",
  casual2v2: "Casual 2v2",
};

function humanizeBattleModePart(part: string): string {
  if (BATTLE_MODE_ALIASES[part]) return BATTLE_MODE_ALIASES[part];

  // Shield NvN tokens (1v1, 2v2) so digit/letter splits don't break them.
  const slots: string[] = [];
  const shielded = part.replace(/(\d)v(\d)/gi, (_, a: string, b: string) => {
    const index = slots.length;
    slots.push(`${a}v${b}`);
    return `‹${index}›`;
  });

  return shielded
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Za-z])(\d)/g, "$1 $2")
    .replace(/([A-Za-z])(‹)/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .replace(/‹(\d+)›/g, (_, index: string) => slots[Number(index)] ?? "");
}

/** Humanize API mode ids like `Ranked1v1_NewArena` → `Ranked 1v1 · New Arena`. */
export function formatBattleMode(
  gameMode?: string | null,
  type?: string | null,
): string {
  const raw = (gameMode ?? type)?.trim();
  if (!raw) return "Unknown";
  if (BATTLE_MODE_ALIASES[raw]) return BATTLE_MODE_ALIASES[raw];

  return raw
    .split(/[_/]+/)
    .filter(Boolean)
    .map(humanizeBattleModePart)
    .join(" · ");
}
