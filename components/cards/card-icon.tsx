import Image from "next/image";
import type { CardPlayMode, NormalizedDeckCard } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

const SIZE = {
  xs: 36,
  sm: 42,
  md: 48,
  lg: 60,
} as const;

function modeLabel(mode: CardPlayMode): string | null {
  if (mode === "evo") return "Evo";
  if (mode === "hero") return "Hero";
  return null;
}

export function CardIcon({
  name,
  imageUrl,
  mode = "normal",
  size = "md",
  className,
}: {
  name: string;
  imageUrl?: string | null;
  mode?: CardPlayMode;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  const px = SIZE[size];
  const label = null; //modeLabel(mode);

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-[9px] border border-[var(--border)] bg-[var(--bg-soft)] shadow-[var(--shadow-sm)] transition-transform duration-150 hover:-translate-y-px",
        className,
      )}
      style={{ width: px, height: px }}
      title={label ? `${name} (${label})` : name}
    >
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={name}
          width={px}
          height={px}
          className="h-full w-full object-cover"
          unoptimized
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center px-0.5 text-center text-[8px] leading-tight text-[var(--text-faint)]">
          {name}
        </div>
      )}
      {label ? (
        <span
          className={cn(
            "absolute right-0.5 bottom-0.5 rounded px-1 text-[8px] font-semibold tracking-wide uppercase",
            mode === "evo"
              ? "bg-[var(--accent)] text-white"
              : "bg-[var(--draw)] text-[#12151a]",
          )}
        >
          {label}
        </span>
      ) : null}
    </div>
  );
}

export function CardIconFromNormalized({
  card,
  size = "md",
}: {
  card: NormalizedDeckCard;
  size?: keyof typeof SIZE;
}) {
  return <CardIcon name={card.name} imageUrl={card.imageUrl} mode={card.mode} size={size} />;
}
