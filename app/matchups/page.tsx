import { DeckStrip } from "@/components/cards/deck-strip";
import { EmptyState } from "@/components/ui/empty-state";
import { SampleBadge } from "@/components/ui/sample-badge";
import { SectionHeader } from "@/components/ui/section-header";
import { cardLookupFromCatalog, loadAnalytics, loadCards } from "@/lib/data/load";
import { formatPct } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MatchupsPage() {
  const [analytics, cards] = await Promise.all([loadAnalytics(), loadCards()]);

  if (!analytics) {
    return (
      <EmptyState
        title="No matchup data"
        description="Sync battles to compute performance against opponent cards, decks, and archetypes."
      />
    );
  }

  const lookup = cardLookupFromCatalog(cards);
  const cardsFaced = analytics.recurringOpponentCards.slice(0, 16);
  const vsCards = analytics.againstOpponentCards.slice(0, 16);
  const vsDecks = analytics.againstOpponentDecks.slice(0, 12);
  const vsArchetypes = analytics.againstArchetypes.slice(0, 12);

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Edges"
        title="Matchups"
        description="Factual records only. Sample size is shown so thin data is never mistaken for certainty."
      />

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface p-5">
          <SectionHeader
            title="Most faced cards"
            description="How often opponent decks contain these cards."
            className="mb-4"
          />
          <div className="space-y-2">
            {cardsFaced.map((row) => (
              <div
                key={row.card}
                className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3">
                  <DeckStrip
                    names={[row.card]}
                    imageByName={(name) => lookup.byName(name).imageUrl}
                    size="sm"
                  />
                  <span className="text-sm">{row.card}</span>
                </div>
                <div className="text-right">
                  <div className="tabular text-sm font-medium">{row.appearances}</div>
                  <div className="text-[11px] text-[var(--text-faint)]">
                    {formatPct(row.appearanceRate)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="surface p-5">
          <SectionHeader
            title="Record vs opponent cards"
            description="Your wins when the opponent deck contains the card."
            className="mb-4"
          />
          <div className="space-y-2">
            {vsCards.map((row) => (
              <div
                key={row.card}
                className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3">
                  <DeckStrip
                    names={[row.card]}
                    imageByName={(name) => lookup.byName(name).imageUrl}
                    size="sm"
                  />
                  <div>
                    <div className="text-sm">{row.card}</div>
                    <div className="text-[11px] text-[var(--text-faint)]">
                      WR {formatPct(row.winRate)}
                    </div>
                  </div>
                </div>
                <SampleBadge wins={row.wins} games={row.games} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="surface p-5">
        <SectionHeader
          title="Vs archetypes"
          description="Heuristic archetypes inferred from opponent win-condition cards. Not official labels."
        />
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {vsArchetypes.map((row) => (
            <div key={row.archetype} className="surface-soft p-4">
              <div className="text-sm font-medium">{row.archetype}</div>
              <div className="mt-3 flex items-end justify-between gap-3">
                <div className="tabular text-2xl font-semibold">{formatPct(row.winRate)}</div>
                <SampleBadge wins={row.wins} games={row.games} />
              </div>
            </div>
          ))}
          {!vsArchetypes.length ? (
            <div className="text-sm text-[var(--text-muted)]">No archetypes inferred yet.</div>
          ) : null}
        </div>
      </section>

      <section className="surface p-5">
        <SectionHeader
          title="Exact opponent decks"
          description="Repeated exact compositions from stored battles."
        />
        <div className="mt-4 space-y-3">
          {vsDecks.map((row) => (
            <div
              key={row.deckIdentityKey}
              className="surface-soft flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div>
                <DeckStrip
                  names={row.cards}
                  imageByName={(name) => lookup.byName(name).imageUrl}
                  size="sm"
                />
                <div className="mt-2 text-xs text-[var(--text-faint)]">
                  {row.archetype ?? "Archetype not inferred"}
                  {row.towerTroop ? ` · ${row.towerTroop}` : ""}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="tabular text-lg font-semibold">{formatPct(row.winRate)}</div>
                <SampleBadge wins={row.wins} games={row.games} />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
