import { sampleSizeInfo, recordLabel } from "@/lib/analytics/sample";
import { cn } from "@/lib/utils";

export function SampleBadge({
  wins,
  games,
  showRecord = true,
}: {
  wins: number;
  games: number;
  showRecord?: boolean;
}) {
  const info = sampleSizeInfo(games);
  const tone =
    info.tier === "meaningful"
      ? "border-[rgba(111,191,154,0.25)] bg-[var(--win-soft)] text-[var(--win)]"
      : info.tier === "preliminary"
        ? "border-[rgba(212,165,116,0.25)] bg-[var(--gold-soft)] text-[var(--gold)]"
        : "border-[var(--border)] bg-white/[0.03] text-[var(--text-muted)]";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {showRecord ? (
        <span className="tabular text-sm font-medium text-[var(--text)]">
          {recordLabel(wins, games)}
        </span>
      ) : null}
      <span
        className={cn(
          "rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-[0.12em] uppercase",
          tone,
        )}
      >
        {info.label}
      </span>
    </div>
  );
}
