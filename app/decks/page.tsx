import { DeckList } from "@/components/decks/deck-list";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import { cardLookupFromCatalog, loadAnalytics, loadCards, loadPlayer } from "@/lib/data/load";
import { PerformanceTally, PersonalAnalytics, PersonalAnalyticsByDeck } from "@/lib/types/dashboard";

export const dynamic = "force-dynamic";

export default async function DecksPage() {
  const [analytics, cards, player] = await Promise.all([
    loadAnalytics(),
    loadCards(),
    loadPlayer(),
  ]);

  if (!analytics?.byDeck?.length) {
    return (
      <EmptyState
        title="No decks analyzed yet"
        description="Sync battles to compute deck performance from your local history."
      />
    );
  }

  const lookup = cardLookupFromCatalog(cards);
  const names = new Set<string>();
  const decks: Array<PersonalAnalyticsByDeck> = [];
  for (const deck of analytics.byDeck) {
    if(deck.cards.length === 8) decks.push(deck);
    for (const name of deck.cards) names.add(name);
  }
  const imageByName: Record<string, string | null> = {};
  for (const name of names) {
    imageByName[name] = lookup.byName(name).imageUrl;
  }

  return (
    <div>
      <SectionHeader
        eyebrow="Lineups"
        title="Decks"
        description="Every distinct deck identity from stored battles, including tower troop. Levels ignored."
      />
      <DeckList
        decks={decks}
        currentDeckIdentityKey={player?.summary.currentDeckIdentityKey}
        imageByName={imageByName}
      />
    </div>
  );
}
