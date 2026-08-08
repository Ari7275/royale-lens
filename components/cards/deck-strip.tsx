import { CardIcon, CardIconFromNormalized } from "@/components/cards/card-icon";
import type { NormalizedDeckCard } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

type Size = "xs" | "sm" | "md" | "lg";

const GAP: Record<Size, string> = {
  xs: "gap-0.5",
  sm: "gap-1",
  md: "gap-1.5",
  lg: "gap-2",
};

export function DeckStrip({
  cards,
  names,
  imageByName,
  size = "md",
  markCurrent = false,
  className,
}: {
  cards?: NormalizedDeckCard[];
  names?: string[];
  imageByName?: (name: string) => string | null | undefined;
  size?: Size;
  markCurrent?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex shrink-0 items-center gap-1.5", className)}>
      <div
        className={cn("grid shrink-0", GAP[size])}
        style={{ gridTemplateColumns: "repeat(4, max-content)" }}
      >
        {cards?.map((card, index) => (
          <CardIconFromNormalized
            key={`${card.name}-${index}`}
            card={card}
            size={size}
          />
        ))}
        {!cards &&
          names?.map((name, index) => (
            <CardIcon
              key={`${name}-${index}`}
              name={name}
              imageUrl={imageByName?.(name)}
              size={size}
            />
          ))}
      </div>
      {markCurrent ? (
        <span className="mx-4 rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-[var(--accent-text)] uppercase">
          Current
        </span>
      ) : null}
    </div>
  );
}
