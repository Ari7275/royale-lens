import { BattleExplorer } from "@/components/battles/battle-explorer";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import { loadBattles, loadPlayer } from "@/lib/data/load";

export const dynamic = "force-dynamic";

export default async function BattlesPage() {
  const [battles, player] = await Promise.all([loadBattles(), loadPlayer()]);

  if (!battles?.battles?.length) {
    return (
      <EmptyState
        title="No battles stored"
        description="Sync your battle log to build a searchable local history."
      />
    );
  }

  return (
    <div>
      <SectionHeader
        eyebrow="History"
        title="Battle log"
        description="Search and filter every battle stored locally. Card levels are never shown."
      />
      <BattleExplorer
        battles={battles.battles.map(({ id, battleTimeIso, normalized }) => ({
          id,
          battleTimeIso,
          normalized,
        }))}
        currentDeckIdentityKey={player?.summary.currentDeckIdentityKey}
      />
    </div>
  );
}
