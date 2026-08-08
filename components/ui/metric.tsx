import { cn } from "@/lib/utils";

type Tone = "default" | "accent" | "win" | "loss" | "draw";

const toneClass: Record<Tone, string> = {
  default: "text-[var(--text)]",
  accent: "text-[var(--accent-text)]",
  win: "text-[var(--win)]",
  loss: "text-[var(--loss)]",
  draw: "text-[var(--draw)]",
};

export function Metric({
  label,
  value,
  hint,
  tone = "default",
  size = "md",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: Tone;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--text-faint)] uppercase">
        {label}
      </div>
      <div
        className={cn(
          "mt-1.5 font-semibold tracking-tight tabular",
          size === "lg" && "text-3xl sm:text-4xl",
          size === "md" && "text-2xl",
          size === "sm" && "text-lg",
          toneClass[tone],
        )}
      >
        {value}
      </div>
      {hint ? <div className="mt-1 text-xs text-[var(--text-muted)]">{hint}</div> : null}
    </div>
  );
}
