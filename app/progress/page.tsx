import { DailyGamesChart } from "@/components/charts/daily-games-chart";
import { RollingWinRateChart } from "@/components/charts/rolling-winrate-chart";
import { EmptyState } from "@/components/ui/empty-state";
import { Metric } from "@/components/ui/metric";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { loadAnalytics } from "@/lib/data/load";
import { formatDateTime, formatPct } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const analytics = await loadAnalytics();

  if (!analytics) {
    return (
      <div className="space-y-6">
        <PageHeader title="Progress" description="Trends across your stored battle history." />
        <EmptyState
          title="No progress data"
          description="Sync battles to unlock rolling form, activity, and deck changes over time."
        />
      </div>
    );
  }

  const recent = analytics.recentPerformance;
  const overall = analytics.longTermPerformance;
  const delta =
    recent.winRate != null && overall.winRate != null ? recent.winRate - overall.winRate : null;
  const switches = analytics.deckUsageOverTime.filter((entry) => entry.changedFromPrevious).slice(-12).reverse();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progress"
        description={`Coverage ${analytics.coverage.period} · ${analytics.totalRecordedGames} stored battles.`}
      />

      <section className="surface grid gap-6 p-5 sm:grid-cols-3 sm:p-6">
        <Metric
          label="Recent WR"
          value={formatPct(recent.winRate)}
          hint={`Last ${recent.windowSize} games`}
          tone={delta == null ? "default" : delta >= 0 ? "win" : "loss"}
          size="lg"
        />
        <Metric
          label="Overall WR"
          value={formatPct(overall.winRate)}
          hint="All stored games"
        />
        <Metric
          label="Recent delta"
          value={
            delta == null
              ? "—"
              : `${delta >= 0 ? "+" : ""}${(delta * 100).toFixed(1)} pts`
          }
          hint="Recent window vs overall"
          tone={delta == null ? "default" : delta >= 0 ? "win" : "loss"}
        />
      </section>

      <Section
        title="Rolling win rate"
        description="A single trend line — 10-battle window over stored history."
      >
        <RollingWinRateChart data={analytics.rollingWinRate} />
      </Section>

      <Section title="Games over time" description="Daily activity from stored battles.">
        <DailyGamesChart data={analytics.dailySeries} />
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section
          title="Elixir leaked"
          description={analytics.elixirLeaked.note}
        >
          <div className="grid grid-cols-3 gap-4">
            <Metric label="Overall" value={analytics.elixirLeaked.averageOverall ?? "—"} />
            <Metric label="On wins" value={analytics.elixirLeaked.averageOnWins ?? "—"} tone="win" />
            <Metric label="On losses" value={analytics.elixirLeaked.averageOnLosses ?? "—"} tone="loss" />
          </div>
        </Section>

        <Section
          title="Deck changes"
          description="Observed switches between consecutive stored battles."
        >
          {switches.length ? (
            <ul className="space-y-3">
              {switches.map((entry) => (
                <li
                  key={`${entry.battleTime}-${entry.deckIdentityKey}`}
                  className="border-b border-[var(--border)] pb-3 last:border-0 last:pb-0"
                >
                  <div className="text-xs text-[var(--text-faint)]">
                    {formatDateTime(entry.battleTime)}
                  </div>
                  <div className="mt-1 text-sm text-[var(--text-muted)]">
                    Switched to {entry.cards.slice(0, 4).join(", ")}
                    {entry.cards.length > 4 ? "…" : ""}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">No deck switches observed yet.</p>
          )}
        </Section>
      </div>

      {!analytics.trophyProgression.length ? (
        <div className="rounded-[12px] border border-dashed border-[var(--border)] px-5 py-4 text-sm text-[var(--text-muted)]">
          Absolute trophy progression is unavailable from the battle log for most Ranked matches.
          {analytics.rankedRatingDeltas.length
            ? ` ${analytics.rankedRatingDeltas.length} ranked delta points were recorded when trophyChange was present.`
            : null}
        </div>
      ) : null}
    </div>
  );
}
