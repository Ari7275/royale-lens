import { DeckStrip } from "@/components/cards/deck-strip";
import { DailyGamesChart } from "@/components/charts/daily-games-chart";
import { RollingWinRateChart } from "@/components/charts/rolling-winrate-chart";
import { WinLossDonut } from "@/components/charts/win-loss-donut";
import { EmptyState } from "@/components/ui/empty-state";
import { OutcomeBadge } from "@/components/ui/outcome";
import { SectionHeader } from "@/components/ui/section-header";
import { StatChip, StatHero } from "@/components/ui/stat";
import { cardLookupFromCatalog, loadDashboardBundle } from "@/lib/data/load";
import { rankedLeagueName } from "@/lib/ranked";
import {
  displayPlayerName,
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
      <EmptyState
        title="Sync your Clash Royale data"
        description="Run a manual sync to generate the local dataset this dashboard reads from."
      />
    );
  }

  const summary = player.summary;
  const lookup = cardLookupFromCatalog(cards);
  const recentBattles = battles.battles.slice(0, 8);
  const deckUsage = analytics.byDeck.slice(0, 5);
  const rankedLeague = rankedLeagueName(
    summary.pathOfLegend.current?.leagueNumber,
  );
  const rankedRating = summary.pathOfLegend.current?.trophies;
  const streak = analytics.streak.current;
  const streakLabel =
    streak.kind === "none"
      ? "No active streak"
      : `${streak.length} ${streak.kind}${streak.length === 1 ? "" : "s"}`;

  const recentTone =
    (analytics.recentPerformance.winRate ?? 0) >= (analytics.winRate ?? 0)
      ? "win"
      : "loss";

  return (
    <div className="space-y-8">
      <section className="surface relative overflow-hidden px-6 py-7 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_280px_at_80%_0%,rgba(212,165,116,0.12),transparent_60%)]" />
        <div className="relative grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="text-[11px] font-medium tracking-[0.22em] text-[var(--text-faint)] uppercase">
              Overview
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              {displayPlayerName(summary.name, summary.tag)}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--text-muted)]">
              <span className="tabular text-[var(--text)]">{summary.tag}</span>
              {summary.clan?.name ? <span>{summary.clan.name}</span> : null}
              {summary.arena ? <span>{summary.arena}</span> : null}
              <span>Synced {formatRelativeTime(player.updatedAt)}</span>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              <StatHero
                label="Win rate"
                value={formatPct(analytics.winRate)}
                hint={`${analytics.wins}W · ${analytics.losses}L · ${analytics.totalRecordedGames} games`}
                tone={(analytics.winRate ?? 0) >= 0.5 ? "win" : "loss"}
              />
              <StatHero
                label="Recent form"
                value={formatPct(analytics.recentPerformance.winRate)}
                hint={`Last ${analytics.recentPerformance.windowSize} battles`}
                tone={recentTone}
              />
              <StatHero
                label="Current streak"
                value={streak.kind === "none" ? "—" : streak.length}
                hint={streakLabel}
                tone={
                  streak.kind === "win"
                    ? "win"
                    : streak.kind === "loss"
                      ? "loss"
                      : "default"
                }
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <StatChip
                label="Trophies"
                value={formatNumber(summary.trophies)}
                tone="gold"
              />
              <StatChip
                label="Best"
                value={formatNumber(summary.bestTrophies)}
              />
              <StatChip
                label="Ranked"
                value={
                  rankedLeague
                    ? `${rankedLeague}${typeof rankedRating === "number" ? ` · ${rankedRating}` : ""}`
                    : "—"
                }
                tone="gold"
              />
              <StatChip
                label="Competitive WR"
                value={formatPct(analytics.competitivePerformance.winRate)}
              />
            </div>
            <div className="surface-soft p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">
                    Current deck
                  </div>
                  <div className="mt-1 text-sm text-[var(--text-muted)]">
                    {summary.currentDeckArchetype ?? "Archetype not inferred"}
                    {summary.currentDeckAverageElixir != null
                      ? ` · ${summary.currentDeckAverageElixir} elixir`
                      : ""}
                    {summary.towerTroop ? ` · ${summary.towerTroop}` : ""}
                  </div>
                </div>
              </div>
              <DeckStrip cards={summary.currentDeck} size="md" markCurrent />
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="surface p-5 lg:col-span-1">
          <SectionHeader
            eyebrow="Distribution"
            title="Wins & losses"
            className="mb-2"
          />
          <WinLossDonut
            wins={analytics.wins}
            losses={analytics.losses}
            draws={analytics.draws}
          />
        </div>
        <div className="surface p-5 lg:col-span-2">
          <SectionHeader
            eyebrow="Trend"
            title="Rolling win rate"
            description="10-battle rolling window across stored history."
            className="mb-2"
          />
          <RollingWinRateChart data={analytics.rollingWinRate} />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface p-5">
          <SectionHeader
            eyebrow="Activity"
            title="Games by day"
            description="Wins and losses stacked from local battle history."
          />
          <DailyGamesChart data={analytics.dailySeries} />
        </div>
        <div className="surface p-5">
          <SectionHeader
            eyebrow="Lineups"
            title="Deck usage"
            description="Most-played decks in your stored battles."
          />
          <div className="space-y-3">
            {deckUsage.map((deck) => (
              <div
                key={deck.deckIdentityKey}
                className="surface-soft flex flex-col gap-3 p-3 transition-colors hover:bg-white/[0.035]"
              >
                <div className="flex items-start justify-between gap-3">
                  <DeckStrip
                    names={deck.cards}
                    imageByName={(name) => lookup.byName(name).imageUrl}
                    size="sm"
                    markCurrent={
                      deck.deckIdentityKey === summary.currentDeckIdentityKey
                    }
                  />
                  <div className="text-right">
                    <div className="tabular text-sm font-semibold">
                      {formatPct(deck.winRate)}
                    </div>
                    <div className="text-[11px] text-[var(--text-faint)]">
                      {deck.wins}/{deck.games}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="surface p-5">
        <SectionHeader
          eyebrow="Recent"
          title="Latest battles"
          description="Newest first from your local store."
        />
        <div className="divide-y divide-[var(--border)]">
          {recentBattles.map((battle) => {
            const n = battle.normalized;
            return (
              <div
                key={battle.id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <OutcomeBadge outcome={n.outcome} />
                    <span className="text-sm text-[var(--text-muted)]">
                      {formatDateTime(n.battleTimeIso)}
                    </span>
                    <span className="text-sm text-[var(--text-faint)]">
                      {n.gameMode ?? n.type}
                    </span>
                  </div>
                  <div className="mt-2 text-sm text-[var(--text)]">
                    vs {displayPlayerName(n.opponent.name, n.opponent.tag)}
                    {n.me.crowns != null && n.opponent.crowns != null
                      ? ` · ${n.me.crowns}–${n.opponent.crowns}`
                      : ""}
                  </div>
                </div>
                <DeckStrip cards={n.me.cards} size="sm" />
                vs
                <DeckStrip cards={n.opponent.cards} size="sm" />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
