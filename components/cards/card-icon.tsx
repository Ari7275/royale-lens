import Image from "next/image";
import type { CardPlayMode, NormalizedDeckCard } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

const SIZE = {
  sm: 36,
  md: 48,
  lg: 64,
} as const;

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
  const modeLabel = null;

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-[10px] border border-white/10 bg-[#0d1016] shadow-[0_8px_20px_rgba(0,0,0,0.35)] transition-transform duration-150 hover:-translate-y-0.5",
        className,
      )}
      style={{ width: px, height: px }}
      title={modeLabel ? `${name} (${modeLabel})` : name}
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
        <div className="flex h-full w-full items-center justify-center px-1 text-center text-[9px] leading-tight text-[var(--text-faint)]">
          {name}
        </div>
      )}
      {modeLabel ? (
        <span
          className={cn(
            "absolute right-0.5 bottom-0.5 rounded px-1 text-[8px] font-semibold tracking-wide uppercase",
            mode === "evo"
              ? "bg-[rgba(143,164,255,0.9)] text-[#0b0d12]"
              : "bg-[rgba(212,165,116,0.95)] text-[#0b0d12]",
          )}
        >
          {modeLabel}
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
