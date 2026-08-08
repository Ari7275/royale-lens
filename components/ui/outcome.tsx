import type { BattleOutcome } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

const styles: Record<BattleOutcome, string> = {
  win: "bg-[var(--win-soft)] text-[var(--win)]",
  loss: "bg-[var(--loss-soft)] text-[var(--loss)]",
  draw: "bg-[var(--draw-soft)] text-[var(--draw)]",
  unknown: "bg-[var(--bg-soft)] text-[var(--text-faint)]",
};

export function OutcomeBadge({
  outcome,
  compact = false,
}: {
  outcome: BattleOutcome;
  compact?: boolean;
}) {
  const label =
    outcome === "win" ? "Win" : outcome === "loss" ? "Loss" : outcome === "draw" ? "Draw" : "—";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md font-medium capitalize",
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs",
        styles[outcome],
      )}
    >
      {label}
    </span>
  );
}

export function OutcomeDot({ outcome }: { outcome: BattleOutcome }) {
  return (
    <span
      className={cn(
        "inline-block h-2 w-2 rounded-full",
        outcome === "win" && "bg-[var(--win)]",
        outcome === "loss" && "bg-[var(--loss)]",
        outcome === "draw" && "bg-[var(--draw)]",
        outcome === "unknown" && "bg-[var(--text-faint)]",
      )}
      aria-hidden="true"
    />
  );
}

export function WinRateBar({
  rate,
  muted = false,
}: {
  rate: number | null | undefined;
  muted?: boolean;
}) {
  const pct = rate == null ? 0 : Math.max(0, Math.min(1, rate)) * 100;
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-soft)]"
      role="meter"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-300",
          muted ? "bg-[var(--text-faint)]" : "bg-[var(--accent)]",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
