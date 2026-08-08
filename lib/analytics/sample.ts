import type { SampleSizeTier } from "@/lib/types/dashboard";

export function sampleSizeInfo(games: number): {
  games: number;
  tier: SampleSizeTier;
  label: string;
} {
  if (games <= 2) return { games, tier: "low", label: "Low sample" };
  if (games <= 9) return { games, tier: "preliminary", label: "Early signal" };
  return { games, tier: "meaningful", label: "Useful sample" };
}

export function recordLabel(wins: number, games: number): string {
  return `${wins} / ${games}`;
}
