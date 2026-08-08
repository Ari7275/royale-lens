import type { BattleOutcome } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

export function OutcomeBadge({ outcome }: { outcome: BattleOutcome }) {
  const styles =
    outcome === "win"
      ? "bg-[var(--win-soft)] text-[var(--win)]"
      : outcome === "loss"
        ? "bg-[var(--loss-soft)] text-[var(--loss)]"
        : outcome === "draw"
          ? "bg-white/[0.06] text-[var(--text-muted)]"
          : "bg-white/[0.04] text-[var(--text-faint)]";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase",
        styles,
      )}
    >
      {outcome}
    </span>
  );
}

export function WinRateBar({
  winRate,
  wins,
  losses,
}: {
  winRate: number | null;
  wins: number;
  losses: number;
}) {
  const total = wins + losses;
  const winPct = total === 0 ? 0 : (wins / total) * 100;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-sm text-[var(--text-muted)]">
          {wins}W · {losses}L
        </span>
        <span className="tabular text-sm font-medium text-[var(--text)]">
          {winRate == null ? "—" : `${(winRate * 100).toFixed(1)}%`}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,var(--win),rgba(111,191,154,0.55))] transition-all duration-300"
          style={{ width: `${winPct}%` }}
        />
      </div>
    </div>
  );
}
