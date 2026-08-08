import { sampleSizeInfo } from "@/lib/analytics/sample";
import type { PersonalAnalytics, PlayerSummary } from "@/lib/types/dashboard";
import { formatPct } from "@/lib/utils";

export type Insight = {
  id: string;
  label: string;
  value: string;
  detail: string;
};

export function buildOverviewInsights(
  analytics: PersonalAnalytics,
  summary: PlayerSummary,
): Insight[] {
  const insights: Insight[] = [];

  const currentDeck = analytics.byDeck.find(
    (d) => d.deckIdentityKey === summary.currentDeckIdentityKey,
  );
  if (currentDeck && currentDeck.games > 0) {
    insights.push({
      id: "current-deck",
      label: "Current deck form",
      value: `${formatPct(currentDeck.winRate)} · ${currentDeck.wins}/${currentDeck.games}`,
      detail:
        currentDeck.games < 5
          ? "Early signal from stored games with this lineup."
          : "Win rate in stored games with your current lineup.",
    });
  }

  const recent = analytics.recentPerformance.winRate;
  const overall = analytics.winRate;
  if (recent != null && overall != null) {
    const delta = recent - overall;
    const improving = delta >= 0.03;
    const declining = delta <= -0.03;
    insights.push({
      id: "trend",
      label: "Recent vs overall",
      value: improving ? "Improving" : declining ? "Cooling off" : "Steady",
      detail: `Last ${analytics.recentPerformance.windowSize}: ${formatPct(recent)} vs overall ${formatPct(overall)}.`,
    });
  }

  const faced = analytics.againstArchetypes
    .filter((row) => row.games > 0)
    .sort((a, b) => b.games - a.games)[0];
  if (faced) {
    insights.push({
      id: "faced",
      label: "Most faced archetype",
      value: faced.archetype,
      detail: `${faced.games} games · ${formatPct(faced.winRate)} WR`,
    });
  }

  const meaningful = analytics.againstOpponentDecks
    .filter((row) => sampleSizeInfo(row.games).tier !== "low")
    .sort((a, b) => (b.winRate ?? 0) - (a.winRate ?? 0));
  const best = meaningful[0];
  const worst = [...meaningful].sort((a, b) => (a.winRate ?? 1) - (b.winRate ?? 1))[0];

  if (best && best.games >= 3) {
    insights.push({
      id: "best-matchup",
      label: "Strongest sampled matchup",
      value: `${formatPct(best.winRate)} vs ${best.archetype ?? "deck"}`,
      detail: `${best.wins}/${best.games} · ${sampleSizeInfo(best.games).label.toLowerCase()}`,
    });
  } else if (worst && worst.games >= 3 && worst !== best) {
    insights.push({
      id: "tough-matchup",
      label: "Toughest sampled matchup",
      value: `${formatPct(worst.winRate)} vs ${worst.archetype ?? "deck"}`,
      detail: `${worst.wins}/${worst.games} · treat cautiously until more games accumulate`,
    });
  }

  return insights.slice(0, 4);
}
