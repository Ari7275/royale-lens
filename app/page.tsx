import Link from "next/link";
import { DeckStrip } from "@/components/cards/deck-strip";
import { RollingWinRateChart } from "@/components/charts/rolling-winrate-chart";
import { EmptyState } from "@/components/ui/empty-state";
import { Metric } from "@/components/ui/metric";
import { OutcomeBadge, OutcomeDot } from "@/components/ui/outcome";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { SyncPanel } from "@/components/system/sync-panel";
import { buildOverviewInsights } from "@/lib/analytics/insights";
import { cardLookupFromCatalog, loadDashboardBundle } from "@/lib/data/load";
import { rankedLeagueName } from "@/lib/ranked";
import {
  displayPlayerName,
  formatBattleMode,
  formatDateTime,
  formatNumber,
  formatPct,
  formatRelativeTime,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const { player, battles, cards, analytics } = await loadDashboardBundle();

  if (!player?.summary || !analytics || !battles) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="RoyaleLens"
          description="Your local Clash Royale performance, grounded in stored battles."
        />
        <EmptyState
          title="Nothing synced yet"
          description="Run a manual sync to pull your profile and battle history into PostgreSQL."
          actionLabel="Open System"
        />
        <SyncPanel />
      </div>
    );
  }

  const summary = player.summary;
  const lookup = cardLookupFromCatalog(cards);
  const recentBattles = battles.battles.slice(0, 8);
  const insights = buildOverviewInsights(analytics, summary);
  const rankedLeague = rankedLeagueName(summary.pathOfLegend.current?.leagueNumber);
  const rankedRating = summary.pathOfLegend.current?.trophies;
  const streak = analytics.streak.current;
  const recentDelta =
    analytics.recentPerformance.winRate != null && analytics.winRate != null
      ? analytics.recentPerformance.winRate - analytics.winRate
      : null;
  const currentDeckStats = analytics.byDeck.find(
    (d) => d.deckIdentityKey === summary.currentDeckIdentityKey,
  );

  const recentTone =
    recentDelta == null ? "default" : recentDelta >= 0 ? "win" : "loss";

  return (
    <div className="space-y-6">
      <PageHeader
        title={displayPlayerName(summary.name, summary.tag)}
        description={[
          summary.tag,
          summary.clan?.name,
          summary.arena,
          `Synced ${formatRelativeTime(player.updatedAt)}`,
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={<SyncPanel compact />}
      />

      <section className="surface overflow-hidden">
        <div className="grid gap-0 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="border-b border-[var(--border)] p-5 sm:p-6 lg:border-r lg:border-b-0">
            <div className="text-[11px] font-medium tracking-[0.16em] text-[var(--text-faint)] uppercase">
              Performance
            </div>
            <div className="mt-5 grid gap-6 sm:grid-cols-3">
              <Metric
                label="Recent form"
                value={formatPct(analytics.recentPerformance.winRate)}
                hint={`${analytics.recentPerformance.wins}W–${analytics.recentPerformance.losses}L · last ${analytics.recentPerformance.windowSize}`}
                tone={recentTone}
                size="lg"
              />
              <Metric
                label="Overall WR"
                value={formatPct(analytics.winRate)}
                hint={`${analytics.wins}W · ${analytics.losses}L · ${analytics.totalRecordedGames} stored`}
              />
              <Metric
                label="Streak"
                value={
                  streak.kind === "none"
                    ? "—"
                    : `${streak.length}${streak.kind === "win" ? "W" : "L"}`
                }
                hint={
                  streak.kind === "none"
                    ? "No active streak"
                    : streak.kind === "win"
                      ? "Winning streak"
                      : "Losing streak"
                }
                tone={
                  streak.kind === "win" ? "win" : streak.kind === "loss" ? "loss" : "default"
                }
              />
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <MetaChip label="Trophies" value={formatNumber(summary.trophies)} />
              <MetaChip label="Best" value={formatNumber(summary.bestTrophies)} />
              <MetaChip
                label="Ranked"
                value={
                  rankedLeague
                    ? `${rankedLeague}${typeof rankedRating === "number" ? ` · ${rankedRating}` : ""}`
                    : "—"
                }
              />
              <MetaChip
                label="Competitive WR"
                value={formatPct(analytics.competitivePerformance.winRate)}
              />
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-medium tracking-[0.16em] text-[var(--text-faint)] uppercase">
                  Current deck
                </div>
                <div className="mt-1 text-sm text-[var(--text-muted)]">
                  {[
                    summary.currentDeckArchetype ?? "Archetype unknown",
                    summary.currentDeckAverageElixir != null
                      ? `${summary.currentDeckAverageElixir} elixir`
                      : null,
                    summary.towerTroop,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
              {currentDeckStats ? (
                <div className="text-right">
                  <div className="tabular text-lg font-semibold">
                    {formatPct(currentDeckStats.winRate)}
                  </div>
                  <div className="text-[11px] text-[var(--text-faint)]">
                    {currentDeckStats.wins}/{currentDeckStats.games} stored
                  </div>
                </div>
              ) : null}
            </div>
            <div className="mt-4">
              <DeckStrip cards={summary.currentDeck} size="md" />
            </div>
            <Link
              href="/decks"
              className="mt-5 inline-flex text-sm font-medium text-[var(--accent-text)] transition-opacity hover:opacity-80"
            >
              View deck performance →
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <Section
          title="Performance trend"
          description="10-battle rolling win rate across your stored history."
        >
          <RollingWinRateChart data={analytics.rollingWinRate} />
        </Section>

        <Section title="Key patterns" description="Factual signals from stored battles.">
          {insights.length ? (
            <ul className="space-y-4">
              {insights.map((insight) => (
                <li key={insight.id} className="border-b border-[var(--border)] pb-4 last:border-0 last:pb-0">
                  <div className="text-[11px] font-medium tracking-[0.12em] text-[var(--text-faint)] uppercase">
                    {insight.label}
                  </div>
                  <div className="mt-1 text-sm font-semibold tracking-tight">{insight.value}</div>
                  <div className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {insight.detail}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              Sync more battles to surface recurring patterns.
            </p>
          )}
        </Section>
      </div>

      <Section
        title="Recent battles"
        description="Latest matches from your accumulated history."
        action={
          <Link
            href="/battles"
            className="text-sm font-medium text-[var(--accent-text)] hover:opacity-80"
          >
            Explore all
          </Link>
        }
        bodyClassName="p-0"
      >
        <div className="divide-y divide-[var(--border)]">
          {recentBattles.map((battle) => {
            const n = battle.normalized;
            return (
              <div
                key={battle.id}
                className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--bg-hover)] sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="flex min-w-[9.5rem] shrink-0 items-start gap-2.5">
                  <OutcomeDot outcome={n.outcome} />
                  <div>
                    <div className="flex items-center gap-2">
                      <OutcomeBadge outcome={n.outcome} compact />
                      <span className="text-xs text-[var(--text-faint)]">
                        {formatDateTime(n.battleTimeIso)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-sm">
                      vs {displayPlayerName(n.opponent.name, n.opponent.tag)}
                      {n.me.crowns != null && n.opponent.crowns != null
                        ? ` · ${n.me.crowns}–${n.opponent.crowns}`
                        : ""}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--text-faint)]">
                      {formatBattleMode(n.gameMode, n.type)}
                    </div>
                  </div>
                </div>
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:justify-end">
                  <DeckStrip
                    cards={n.me.cards}
                    size="xs"
                    markCurrent={n.me.deckIdentityKey === summary.currentDeckIdentityKey}
                  />
                  <DeckStrip
                    names={n.opponent.cardNames}
                    imageByName={(name) => lookup.byName(name).imageUrl}
                    size="xs"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Section>
    </div>
  );
}

function MetaChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2">
      <div className="text-[10px] tracking-[0.12em] text-[var(--text-faint)] uppercase">{label}</div>
      <div className="mt-0.5 text-sm font-medium tabular">{value}</div>
    </div>
  );
}
