import { cn } from "@/lib/utils";

export function StatHero({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "default" | "win" | "loss" | "gold";
}) {
  const toneClass =
    tone === "win"
      ? "text-[var(--win)]"
      : tone === "loss"
        ? "text-[var(--loss)]"
        : tone === "gold"
          ? "text-[var(--gold)]"
          : "text-[var(--text)]";

  return (
    <div>
      <div className="text-[11px] font-medium tracking-[0.18em] text-[var(--text-faint)] uppercase">
        {label}
      </div>
      <div className={cn("mt-2 text-4xl font-semibold tracking-tight tabular sm:text-5xl", toneClass)}>
        {value}
      </div>
      {hint ? <div className="mt-2 text-sm text-[var(--text-muted)]">{hint}</div> : null}
    </div>
  );
}

export function StatChip({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "default" | "win" | "loss" | "gold";
}) {
  const valueTone =
    tone === "win"
      ? "text-[var(--win)]"
      : tone === "loss"
        ? "text-[var(--loss)]"
        : tone === "gold"
          ? "text-[var(--gold)]"
          : "text-[var(--text)]";

  return (
    <div className="surface-soft px-4 py-3">
      <div className="text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">{label}</div>
      <div className={cn("mt-1 text-lg font-semibold tracking-tight tabular", valueTone)}>{value}</div>
    </div>
  );
}
