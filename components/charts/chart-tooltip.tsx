export function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number | string; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[var(--border-strong)] bg-[#12151c]/95 backdrop-blur-md px-3 py-2 shadow-[var(--shadow)]">
      {label ? <div className="mb-1 text-[11px] text-[var(--text-faint)]">{label}</div> : null}
      <div className="space-y-1">
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: entry.color ?? "var(--gold)" }}
            />
            <span className="text-[var(--text-muted)]">{entry.name}</span>
            <span className="ml-auto tabular font-medium text-[var(--text)]">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
