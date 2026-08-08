import { sampleSizeInfo } from "@/lib/analytics/sample";
import { cn, formatPct } from "@/lib/utils";

export function SampleSizeIndicator({
  games,
  wins,
  winRate,
  showRecord = true,
  className,
}: {
  games: number;
  wins?: number;
  winRate?: number | null;
  showRecord?: boolean;
  className?: string;
}) {
  const info = sampleSizeInfo(games);
  const emphasize = info.tier === "meaningful";

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {showRecord && wins != null ? (
        <span
          className={cn(
            "tabular text-sm font-semibold",
            emphasize ? "text-[var(--text)]" : "text-[var(--text-muted)]",
          )}
        >
          {wins}/{games}
          {winRate != null ? (
            <span className="ml-1.5 font-medium text-[var(--text-faint)]">
              {formatPct(winRate)}
            </span>
          ) : null}
        </span>
      ) : null}
      <span
        className={cn(
          "rounded-md px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase",
          info.tier === "low" && "bg-[var(--bg-soft)] text-[var(--text-faint)]",
          info.tier === "preliminary" && "bg-[var(--draw-soft)] text-[var(--draw)]",
          info.tier === "meaningful" && "bg-[var(--accent-soft)] text-[var(--accent-text)]",
        )}
      >
        {info.tier === "low" ? "Low sample" : info.tier === "preliminary" ? "Early signal" : "Useful sample"}
      </span>
    </div>
  );
}
