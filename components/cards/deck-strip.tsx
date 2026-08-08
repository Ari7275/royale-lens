import type { NormalizedDeckCard } from "@/lib/types/dashboard";
import { CardIcon, CardIconFromNormalized } from "./card-icon";
import { cn } from "@/lib/utils";

export function DeckStrip({
  cards,
  names,
  imageByName,
  size = "md",
  className,
  markCurrent,
}: {
  cards?: NormalizedDeckCard[];
  names?: string[];
  imageByName?: (name: string) => string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
  markCurrent?: boolean;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {markCurrent ? (
        <span className="mr-1 rounded-full border border-[rgba(212,165,116,0.35)] bg-[var(--gold-soft)] px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[var(--gold)] uppercase">
          Current
        </span>
      ) : null}
      {cards?.length
        ? cards.map((card, index) => (
            <CardIconFromNormalized key={`${card.name}-${index}`} card={card} size={size} />
          ))
        : names?.map((name, index) => (
            <CardIcon
              key={`${name}-${index}`}
              name={name}
              imageUrl={imageByName?.(name)}
              size={size}
            />
          ))}
    </div>
  );
}
