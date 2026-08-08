export type SampleSizeTier = "low" | "preliminary" | "meaningful";

export type SampleSizeInfo = {
  games: number;
  tier: SampleSizeTier;
  label: string;
};

/**
 * Qualitative sample-size labels for UI. Not a statistical confidence interval.
 * Thresholds are product heuristics for local personal datasets.
 */
export function sampleSizeInfo(games: number): SampleSizeInfo {
  if (games <= 2) {
    return { games, tier: "low", label: "Low sample" };
  }
  if (games <= 9) {
    return { games, tier: "preliminary", label: "Preliminary" };
  }
  return { games, tier: "meaningful", label: "Meaningful sample" };
}

export function recordLabel(wins: number, games: number): string {
  return `${wins} / ${games}`;
}
