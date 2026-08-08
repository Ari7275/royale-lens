import { DeckStrip } from "@/components/cards/deck-strip";
import { UsageBars } from "@/components/charts/usage-bars";
import { MetaExplorer } from "@/components/meta/meta-explorer";
import { EmptyState } from "@/components/ui/empty-state";
import { Metric } from "@/components/ui/metric";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { cardLookupFromCatalog, loadCards, loadMeta } from "@/lib/data/load";
import { formatPct, formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MetaPage() {
  const [meta, cards] = await Promise.all([loadMeta(), loadCards()]);

  if (!meta?.derived) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Meta"
          description="Official leaderboard captures and RoyaleLens top-player samples."
        />
        <EmptyState
          title="No meta sample"
          description="Run a full sync to capture the official leaderboard and sample top-player decks."
        />
      </div>
    );
  }

  const lookup = cardLookupFromCatalog(cards);
  const { derived } = meta;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meta"
        description="A local sample of official top-player observations — not the complete Clash Royale meta."
      />

      <div className="rounded-[14px] border border-[var(--border)] bg-[var(--accent-soft)]/40 px-5 py-4 text-sm leading-relaxed text-[var(--text-muted)]">
        <strong className="font-medium text-[var(--text)]">Scope:</strong>{" "}
        {meta.disclaimer} Source capture:{" "}
        <span className="text-[var(--text)]">{meta.leaderboardSource}</span> · preference{" "}
        <span className="text-[var(--text)]">{meta.leaderboardPreference}</span> · updated{" "}
        {formatRelativeTime(meta.updatedAt)}.
      </div>

      <section className="surface grid gap-6 p-5 sm:grid-cols-4">
        <Metric label="Profiles fetched" value={`${derived.sampleSizeFetched}`} size="lg" />
        <Metric label="Requested" value={`${derived.sampleSizeRequested}`} />
        <Metric label="Failed" value={`${meta.failedSamples.length}`} />
        <Metric label="Leaderboard rows" value={`${meta.leaderboard.items.length}`} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Card usage in sample" description="Share of sampled decks containing each card.">
          <UsageBars data={derived.commonlyUsedCards.slice(0, 12)} />
        </Section>
        <Section
          title="Archetype distribution"
          description="Heuristic labels only when a clear win-condition set matched."
        >
          <UsageBars
            data={derived.archetypeCandidates.slice(0, 12).map((row) => ({
              name: row.archetype,
              usageRate: row.usageRate,
            }))}
          />
        </Section>
      </div>

      <Section title="Common top decks" description="Exact deck identity among the latest sample.">
        <div className="space-y-3">
          {derived.commonlyUsedDecks.slice(0, 8).map((row) => (
            <div
              key={row.deckIdentityKey}
              className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)]/50 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <DeckStrip
                  names={row.cards}
                  imageByName={(name) => lookup.byName(name).imageUrl}
                  size="xs"
                />
                <div className="mt-2 text-xs text-[var(--text-faint)]">
                  {[row.archetypeCandidate, row.towerTroop].filter(Boolean).join(" · ") || "Deck"}
                </div>
              </div>
              <div className="text-sm">
                <div className="tabular font-semibold">{formatPct(row.usageRate)}</div>
                <div className="text-xs text-[var(--text-faint)]">
                  {row.count}/{derived.sampleSizeFetched}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <MetaExplorer
        meta={meta}
        imageMap={{
          ...(cards?.index.byName
            ? Object.fromEntries(
                Object.entries(cards.index.byName).map(([name, value]) => [
                  name,
                  value.imageUrl,
                ]),
              )
            : {}),
        }}
      />
    </div>
  );
}
