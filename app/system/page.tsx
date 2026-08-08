import { SyncPanel } from "@/components/system/sync-panel";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import { StatChip } from "@/components/ui/stat";
import { loadDashboardBundle } from "@/lib/data/load";
import { formatDateTime, formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SystemPage() {
  const { player, battles, cards, meta, analytics, context } = await loadDashboardBundle();

  if (!player && !battles) {
    return (
      <div className="space-y-6">
        <EmptyState
          title="Nothing synced yet"
          description="Run a sync from here or the terminal to populate local JSON files."
        />
        <SyncPanel />
      </div>
    );
  }

  const firstBattle = analytics?.coverage.earliestBattleTime ?? null;
  const latestBattle = analytics?.coverage.latestBattleTime ?? null;

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Diagnostics"
        title="System"
        description="Local dataset health. Sync only when you choose — from this page or the terminal."
      />

      <SyncPanel />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <SyncChip label="Player sync" at={player?.updatedAt} />
        <SyncChip label="Battle sync" at={battles?.updatedAt} />
        <SyncChip label="Cards sync" at={cards?.updatedAt} />
        <SyncChip label="Meta sync" at={meta?.updatedAt} />
        <SyncChip label="Context sync" at={context?.updatedAt} />
        <SyncChip label="Analytics built" at={analytics?.updatedAt} />
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatChip label="Stored battles" value={`${battles?.battleCount ?? 0}`} tone="gold" />
        <StatChip label="First battle" value={formatDateTime(firstBattle)} />
        <StatChip label="Latest battle" value={formatDateTime(latestBattle)} />
        <StatChip
          label="Meta sample"
          value={`${meta?.derived.sampleSizeFetched ?? 0}`}
        />
      </section>

      {analytics?.dataLimitations?.length ? (
        <section className="surface p-5">
          <SectionHeader
            title="Known API limitations"
            description="These are documented constraints, not bugs in the dashboard."
          />
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--text-muted)]">
            {analytics.dataLimitations.map((line) => (
              <li key={line} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--gold)]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {context ? (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatChip label="Upcoming chests" value={`${context.upcomingChests.items.length}`} />
          <StatChip label="Events" value={`${context.events.items.length}`} />
          <StatChip label="Clan linked" value={context.clan.tag ? "Yes" : "No"} />
          <StatChip label="Side leaderboards" value={`${context.leaderboards.items.length}`} />
        </section>
      ) : null}
    </div>
  );
}

function SyncChip({ label, at }: { label: string; at?: string | null }) {
  return (
    <div className="surface-soft px-4 py-4">
      <div className="text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">{label}</div>
      <div className="mt-2 text-lg font-semibold tracking-tight">
        {at ? formatRelativeTime(at) : "Not synced"}
      </div>
      <div className="mt-1 text-xs text-[var(--text-faint)]">{at ? formatDateTime(at) : "—"}</div>
    </div>
  );
}
