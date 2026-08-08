import { BattleExplorer } from "@/components/battles/battle-explorer";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { loadBattles, loadPlayer } from "@/lib/data/load";

export const dynamic = "force-dynamic";

export default async function BattlesPage() {
  const [battles, player] = await Promise.all([loadBattles(), loadPlayer()]);

  if (!battles?.battles.length) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Battles"
          description="Searchable history of every battle RoyaleLens has stored."
        />
        <EmptyState
          title="No battles stored"
          description="Run a sync while battles are still in the official API window to start accumulating history."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Battles"
        description={`${battles.battleCount} stored matches · oldest history only exists if synced in time.`}
      />
      <BattleExplorer
        battles={battles.battles.map((b) => ({
          id: b.id,
          battleTimeIso: b.battleTimeIso,
          normalized: b.normalized,
        }))}
        currentDeckIdentityKey={player?.summary.currentDeckIdentityKey}
      />
    </div>
  );
}
