export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="surface flex min-h-[40vh] flex-col items-center justify-center px-8 py-16 text-center">
      <div className="text-[11px] tracking-[0.2em] text-[var(--text-faint)] uppercase">
        No data yet
      </div>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
        {description}
      </p>
      <p className="mt-6 text-sm text-[var(--text-muted)]">
        Use <span className="text-[var(--gold)]">Run sync</span> in the sidebar, or:
      </p>
      <code className="mt-3 rounded-xl border border-[var(--border)] bg-white/[0.03] px-4 py-2 text-sm text-[var(--gold)]">
        npm run sync
      </code>
    </div>
  );
}
