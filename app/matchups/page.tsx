import { CardIcon } from "@/components/cards/card-icon";
import { DeckStrip } from "@/components/cards/deck-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SampleSizeIndicator } from "@/components/ui/sample-size";
import { Section } from "@/components/ui/section";
import { WinRateBar } from "@/components/ui/outcome";
import { sampleSizeInfo } from "@/lib/analytics/sample";
import { cardLookupFromCatalog, loadAnalytics, loadCards } from "@/lib/data/load";
import { cn, formatPct } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MatchupsPage() {
  const [analytics, cards] = await Promise.all([loadAnalytics(), loadCards()]);

  if (!analytics) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Matchups"
          description="What you face — and how those matchups resolve in stored games."
        />
        <EmptyState
          title="No matchup data"
          description="Sync battles to accumulate opponent cards, decks, and archetypes."
        />
      </div>
    );
  }

  const lookup = cardLookupFromCatalog(cards);
  const archetypes = analytics.againstArchetypes.slice(0, 12);
  const decks = analytics.againstOpponentDecks.slice(0, 12);
  const cardsFaced = analytics.againstOpponentCards.slice(0, 16);
  const recurring = analytics.recurringOpponentCards.slice(0, 16);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Matchups"
        description="Sample size matters. Low-sample rows stay visually quiet so 0/1 never looks like 20/40."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Section
          title="Archetypes faced"
          description="Heuristic win-condition labels from opponent decks."
        >
          <MatchupList
            rows={archetypes.map((row) => ({
              key: row.archetype,
              title: row.archetype,
              games: row.games,
              wins: row.wins,
              winRate: row.winRate,
            }))}
          />
        </Section>

        <Section
          title="Commonly faced cards"
          description="How often each card appears in opponent decks."
        >
          <div className="space-y-3">
            {recurring.map((row) => (
              <div key={row.card} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <CardIcon
                    name={row.card}
                    imageUrl={lookup.byName(row.card).imageUrl}
                    size="xs"
                  />
                  <span className="truncate text-sm font-medium">{row.card}</span>
                </div>
                <div className="text-right text-xs text-[var(--text-muted)]">
                  <div className="tabular font-medium text-[var(--text)]">{row.appearances}</div>
                  <div>{formatPct(row.appearanceRate)}</div>
                </div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <Section
        title="Exact opponent decks"
        description="Identity includes cards + tower troop. Prefer useful samples."
      >
        <div className="space-y-3">
          {decks.map((row) => {
            const sample = sampleSizeInfo(row.games);
            return (
              <div
                key={row.deckIdentityKey}
                className={cn(
                  "rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)]/60 p-4",
                  sample.tier === "low" && "opacity-80",
                )}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <DeckStrip
                      names={row.cards}
                      imageByName={(name) => lookup.byName(name).imageUrl}
                      size="xs"
                    />
                    <div className="mt-2 text-xs text-[var(--text-faint)]">
                      {[row.archetype, row.towerTroop].filter(Boolean).join(" · ") || "Opponent deck"}
                    </div>
                  </div>
                  <div className="w-full max-w-[11rem] space-y-2">
                    <div
                      className={cn(
                        "tabular text-xl font-semibold",
                        sample.tier === "low" ? "text-[var(--text-muted)]" : "text-[var(--text)]",
                      )}
                    >
                      {formatPct(row.winRate)}
                    </div>
                    <SampleSizeIndicator games={row.games} wins={row.wins} />
                    <WinRateBar rate={row.winRate} muted={sample.tier === "low"} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <Section
        title="Performance vs opponent cards"
        description="Record when the card appears in the opponent deck — not causal proof."
      >
        <MatchupList
          rows={cardsFaced.map((row) => ({
            key: row.card,
            title: row.card,
            games: row.games,
            wins: row.wins,
            winRate: row.winRate,
          }))}
          dense
        />
      </Section>
    </div>
  );
}

function MatchupList({
  rows,
  dense = false,
}: {
  rows: Array<{
    key: string;
    title: string;
    games: number;
    wins: number;
    winRate: number | null;
  }>;
  dense?: boolean;
}) {
  if (!rows.length) {
    return <p className="text-sm text-[var(--text-muted)]">No data yet.</p>;
  }

  return (
    <div className={cn("space-y-3", dense && "grid gap-3 sm:grid-cols-2 sm:space-y-0")}>
      {rows.map((row) => {
        const sample = sampleSizeInfo(row.games);
        return (
          <div key={row.key} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="truncate text-sm font-medium">{row.title}</div>
              <SampleSizeIndicator
                games={row.games}
                wins={row.wins}
                winRate={row.winRate}
              />
            </div>
            <WinRateBar rate={row.winRate} muted={sample.tier === "low"} />
          </div>
        );
      })}
    </div>
  );
}
