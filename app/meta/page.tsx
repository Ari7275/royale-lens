import { DeckStrip } from "@/components/cards/deck-strip";
import { UsageBars } from "@/components/charts/usage-bars";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import { StatChip } from "@/components/ui/stat";
import { cardLookupFromCatalog, loadCards, loadMeta } from "@/lib/data/load";
import { formatPct, formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MetaPage() {
  const [meta, cards] = await Promise.all([loadMeta(), loadCards()]);

  if (!meta?.derived) {
    return (
      <EmptyState
        title="No meta sample"
        description="Run a full sync to sample top Ranked players and derive local meta stats."
      />
    );
  }

  const lookup = cardLookupFromCatalog(cards);
  const { derived } = meta;

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Sample"
        title="Meta"
        description={meta.disclaimer}
      />

      <div className="surface border-[rgba(212,165,116,0.2)] bg-[linear-gradient(180deg,rgba(212,165,116,0.08),transparent)] px-5 py-4 text-sm leading-relaxed text-[var(--text-muted)]">
        This represents the locally sampled top-player dataset, not the complete Clash Royale meta.
        Source: <span className="text-[var(--text)]">{meta.leaderboardSource}</span> · preference{" "}
        <span className="text-[var(--text)]">{meta.leaderboardPreference}</span>.
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatChip label="Sample size" value={`${derived.sampleSizeFetched}`} tone="gold" />
        <StatChip label="Requested" value={`${derived.sampleSizeRequested}`} />
        <StatChip label="Failed" value={`${meta.failedSamples.length}`} />
        <StatChip label="Updated" value={formatRelativeTime(meta.updatedAt)} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="surface p-5">
          <SectionHeader title="Most common cards" description="Usage rate among sampled players." />
          <UsageBars data={derived.commonlyUsedCards.slice(0, 12)} />
        </div>
        <div className="surface p-5">
          <SectionHeader
            title="Archetype candidates"
            description="Heuristic win-condition inference only."
          />
          <UsageBars
            data={derived.archetypeCandidates.slice(0, 12).map((row) => ({
              name: row.archetype,
              usageRate: row.usageRate,
            }))}
          />
        </div>
      </section>

      <section className="surface p-5">
        <SectionHeader
          title="Tower troops"
          description="Support card usage among sampled top decks."
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {derived.commonlyUsedTowerTroops.map((row) => (
            <div key={row.name} className="surface-soft p-4">
              <div className="text-sm font-medium">{row.name}</div>
              <div className="mt-2 tabular text-2xl font-semibold text-[var(--gold)]">
                {formatPct(row.usageRate)}
              </div>
              <div className="mt-1 text-xs text-[var(--text-faint)]">
                {row.count}/{derived.sampleSizeFetched}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="surface p-5">
        <SectionHeader
          title="Most common exact decks"
          description="Repeated compositions in the sampled leaderboard set."
        />
        <div className="mt-4 space-y-3">
          {derived.commonlyUsedDecks.slice(0, 15).map((row) => (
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
                  {row.archetypeCandidate ?? "Archetype not inferred"}
                  {row.towerTroop ? ` · ${row.towerTroop}` : ""}
                </div>
              </div>
              <div className="text-right">
                <div className="tabular text-lg font-semibold">{formatPct(row.usageRate)}</div>
                <div className="text-xs text-[var(--text-faint)]">
                  {row.count}/{derived.sampleSizeFetched}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
