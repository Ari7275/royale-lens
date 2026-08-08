import { DeckList } from "@/components/decks/deck-list";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import type { PersonalAnalyticsByDeck } from "@/lib/types/dashboard";
import { cardLookupFromCatalog, loadAnalytics, loadCards, loadPlayer } from "@/lib/data/load";

export const dynamic = "force-dynamic";

export default async function DecksPage() {
  const [analytics, cards, player] = await Promise.all([
    loadAnalytics(),
    loadCards(),
    loadPlayer(),
  ]);

  if (!analytics) {
    return (
      <div className="space-y-6">
        <PageHeader title="Decks" description="Performance by exact lineup and tower troop." />
        <EmptyState
          title="No deck analytics yet"
          description="Sync battles to measure how each stored lineup performs."
        />
      </div>
    );
  }

  const lookup = cardLookupFromCatalog(cards);
  const decks: PersonalAnalyticsByDeck[] = analytics.byDeck.filter(
    (deck) => deck.cards.length === 8,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Decks"
        description="Exact deck identity ignores card levels. Current lineup is highlighted when it appears in stored games."
      />
      {decks.length ? (
        <DeckList
          decks={decks}
          imageMap={Object.fromEntries(
            decks.flatMap((deck) =>
              deck.cards.map((name) => [name, lookup.byName(name).imageUrl] as const),
            ),
          )}
          currentDeckIdentityKey={player?.summary.currentDeckIdentityKey}
        />
      ) : (
        <EmptyState
          title="No standard decks found"
          description="Stored battles did not include complete 8-card lineups yet."
        />
      )}
    </div>
  );
}
