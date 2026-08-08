import { DailyGamesChart } from "@/components/charts/daily-games-chart";
import { RollingWinRateChart } from "@/components/charts/rolling-winrate-chart";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import { StatChip } from "@/components/ui/stat";
import { loadAnalytics } from "@/lib/data/load";
import { formatPct } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const analytics = await loadAnalytics();

  if (!analytics) {
    return (
      <EmptyState
        title="No progress data"
        description="Sync battles to chart performance over your local history."
      />
    );
  }

  const recent = analytics.recentPerformance.winRate;
  const overall = analytics.winRate;
  const delta =
    recent != null && overall != null ? Number(((recent - overall) * 100).toFixed(1)) : null;

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Trends"
        title="Progress"
        description="Charts built only from locally stored battles. Unavailable metrics are called out explicitly."
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatChip label="Overall WR" value={formatPct(overall)} />
        <StatChip
          label="Recent WR"
          value={formatPct(recent)}
          tone={(recent ?? 0) >= (overall ?? 0) ? "win" : "loss"}
        />
        <StatChip
          label="Recent vs overall"
          value={delta == null ? "—" : `${delta > 0 ? "+" : ""}${delta} pts`}
          tone={delta == null ? "default" : delta >= 0 ? "win" : "loss"}
        />
        <StatChip
          label="Avg elixir leaked"
          value={analytics.elixirLeaked.averageOverall?.toFixed(1) ?? "—"}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface p-5">
          <SectionHeader
            title="Rolling win rate"
            description="10-battle rolling window."
          />
          <RollingWinRateChart data={analytics.rollingWinRate} />
        </div>
        <div className="surface p-5">
          <SectionHeader title="Wins & losses by day" description="Local daily activity." />
          <DailyGamesChart data={analytics.dailySeries} />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface p-5">
          <SectionHeader
            title="Elixir leaked"
            description={analytics.elixirLeaked.note}
          />
          <div className="mt-4 grid grid-cols-3 gap-3">
            <MiniStat label="Overall" value={analytics.elixirLeaked.averageOverall} />
            <MiniStat label="On wins" value={analytics.elixirLeaked.averageOnWins} tone="win" />
            <MiniStat label="On losses" value={analytics.elixirLeaked.averageOnLosses} tone="loss" />
          </div>
        </div>

        <div className="surface p-5">
          <SectionHeader
            title="Trophy / rating history"
            description="Absolute trophy progression requires startingTrophies on battles."
          />
          {analytics.trophyProgression.length ? (
            <div className="mt-3 space-y-2 text-sm">
              {analytics.trophyProgression
                .slice(-8)
                .reverse()
                .map((point) => (
                  <div
                    key={`${point.battleTime}-${point.startingTrophies}`}
                    className="flex justify-between gap-3 text-[var(--text-muted)]"
                  >
                    <span>{point.battleTime.slice(0, 16).replace("T", " ")}</span>
                    <span className="tabular text-[var(--text)]">
                      {point.startingTrophies}
                      {point.trophyChange != null
                        ? ` (${point.trophyChange > 0 ? "+" : ""}${point.trophyChange})`
                        : ""}
                    </span>
                  </div>
                ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-[var(--border)] px-4 py-8 text-sm leading-relaxed text-[var(--text-muted)]">
              Absolute trophy history cannot be calculated from the current battle log.
              Ranked battles in this dataset usually omit <code>startingTrophies</code>, and
              rating deltas often appear only on wins.
              {analytics.rankedRatingDeltas.length ? (
                <div className="mt-3 text-[var(--text)]">
                  {analytics.rankedRatingDeltas.length} ranked battles include a rating delta
                  only — not enough to reconstruct a full rating curve.
                </div>
              ) : null}
            </div>
          )}
        </div>
      </section>

      <section className="surface p-5">
        <SectionHeader
          title="Deck usage over time"
          description="When your stored lineup identity changed between battles."
        />
        <div className="mt-4 space-y-2">
          {analytics.deckUsageOverTime
            .filter((entry) => entry.changedFromPrevious)
            .slice(-12)
            .reverse()
            .map((entry) => (
              <div
                key={`${entry.battleTime}-${entry.deckIdentityKey}`}
                className="flex flex-col gap-1 rounded-xl px-2 py-2 text-sm hover:bg-white/[0.02] sm:flex-row sm:justify-between"
              >
                <span className="text-[var(--text-muted)]">
                  {entry.battleTime.slice(0, 16).replace("T", " ")}
                </span>
                <span className="text-[var(--text)]">{entry.cards.join(" · ")}</span>
              </div>
            ))}
          {!analytics.deckUsageOverTime.some((e) => e.changedFromPrevious) ? (
            <div className="text-sm text-[var(--text-muted)]">
              No deck switches observed in stored history.
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number | null;
  tone?: "default" | "win" | "loss";
}) {
  const color =
    tone === "win" ? "text-[var(--win)]" : tone === "loss" ? "text-[var(--loss)]" : "text-[var(--text)]";
  return (
    <div className="surface-soft px-3 py-3">
      <div className="text-[10px] tracking-[0.14em] text-[var(--text-faint)] uppercase">{label}</div>
      <div className={`mt-1 tabular text-xl font-semibold ${color}`}>
        {value == null ? "—" : value.toFixed(1)}
      </div>
    </div>
  );
}
