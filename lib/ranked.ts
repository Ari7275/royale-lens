const RANKED_LEAGUE_NAMES: Record<number, string> = {
  1: "Challenger I",
  2: "Challenger II",
  3: "Challenger III",
  4: "Grand Challenger",
  5: "Royal Champion",
  6: "Master I",
  7: "Master II",
  8: "Master III",
  9: "Champion",
  10: "Grand Champion",
  11: "Royal Champion+",
  12: "Ultimate Champion",
};

export function rankedLeagueName(leagueNumber: number | null | undefined): string | null {
  if (leagueNumber == null || !Number.isFinite(leagueNumber)) return null;
  return RANKED_LEAGUE_NAMES[leagueNumber] ?? `League ${leagueNumber}`;
}

export function formatRankedProgress(result: {
  leagueNumber?: number | null;
  trophies?: number | null;
  rank?: number | null;
} | null | undefined): string | null {
  if (!result) return null;
  const league = rankedLeagueName(result.leagueNumber);
  if (!league) return null;
  const parts = [league];
  if (typeof result.trophies === "number") parts.push(`${result.trophies} rating`);
  if (typeof result.rank === "number") parts.push(`#${result.rank}`);
  return parts.join(" · ");
}
