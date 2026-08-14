import { CoachContextPanel } from "@/components/system/coach-context-panel";
import { SyncPanel } from "@/components/system/sync-panel";
import { EmptyState } from "@/components/ui/empty-state";
import { Metric } from "@/components/ui/metric";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { loadDashboardBundle } from "@/lib/data/load";
import { formatDateTime, formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SystemPage() {
  const { player, battles, cards, meta, analytics, context } = await loadDashboardBundle();

  const hasData = Boolean(player || battles);

  return (
    <div className="space-y-6">
      <PageHeader
        title="System"
        description="Diagnostics for your Postgres-backed dataset. Sync from this machine; the Vercel dashboard only reads the database."
        actions={<ThemeToggle />}
      />

      <SyncPanel />
      <CoachContextPanel />

      {!hasData ? (
        <EmptyState
          title="Database is empty"
          description="Run a sync to populate PostgreSQL with your player, battles, and meta sample."
          actionHref="/system"
          actionLabel="Use Run sync above"
        />
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <StatusCard label="Player" at={player?.updatedAt} />
            <StatusCard label="Battles" at={battles?.updatedAt} />
            <StatusCard label="Cards" at={cards?.updatedAt} />
            <StatusCard label="Meta sample" at={meta?.updatedAt} />
            <StatusCard label="Context" at={context?.updatedAt} />
            <StatusCard label="Analytics" at={analytics?.updatedAt} />
          </section>

          <section className="surface grid gap-6 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Stored battles" value={`${battles?.battleCount ?? 0}`} size="lg" />
            <Metric
              label="Oldest battle"
              value={formatDateTime(analytics?.coverage.earliestBattleTime)}
            />
            <Metric
              label="Newest battle"
              value={formatDateTime(analytics?.coverage.latestBattleTime)}
            />
            <Metric
              label="Meta profiles"
              value={`${meta?.derived.sampleSizeFetched ?? 0}`}
            />
          </section>

          <Section title="Database" description="PostgreSQL is the source of truth for this app.">
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li>Primary player: {player?.playerTag ?? "—"}</li>
              <li>Card catalog rows available: {cards ? "yes" : "not synced"}</li>
              <li>
                Context extras:{" "}
                {context
                  ? `${context.upcomingChests.items.length} chests · ${context.events.items.length} events`
                  : "not synced"}
              </li>
              <li>
                Meta source: {meta?.leaderboardSource ?? "—"} · preference{" "}
                {meta?.leaderboardPreference ?? "—"}
              </li>
            </ul>
          </Section>

          {analytics?.dataLimitations?.length ? (
            <Section
              title="API limitations"
              description="Documented constraints — not dashboard bugs."
            >
              <ul className="space-y-3 text-sm leading-relaxed text-[var(--text-muted)]">
                {analytics.dataLimitations.map((line) => (
                  <li key={line} className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </>
      )}
    </div>
  );
}

function StatusCard({ label, at }: { label: string; at?: string | null }) {
  return (
    <div className="surface px-4 py-4">
      <div className="text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">{label}</div>
      <div className="mt-2 text-lg font-semibold tracking-tight">
        {at ? formatRelativeTime(at) : "Not synced"}
      </div>
      <div className="mt-1 text-xs text-[var(--text-faint)]">
        {at ? formatDateTime(at) : "—"}
      </div>
    </div>
  );
}
