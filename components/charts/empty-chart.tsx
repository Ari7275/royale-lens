export function EmptyChart({ label = "Not enough data yet" }: { label?: string }) {
  return (
    <div className="flex h-[220px] items-center justify-center rounded-[12px] border border-dashed border-[var(--border)] bg-[var(--bg-soft)]/50 text-sm text-[var(--text-faint)]">
      {label}
    </div>
  );
}
