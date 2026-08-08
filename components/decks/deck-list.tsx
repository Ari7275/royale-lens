"use client";

import { useMemo, useState } from "react";
import { DeckStrip } from "@/components/cards/deck-strip";
import { WinRateBar } from "@/components/ui/outcome";
import { SampleBadge } from "@/components/ui/sample-badge";
import type { PersonalAnalytics } from "@/lib/types/dashboard";
import { formatDateTime, formatPct } from "@/lib/utils";

type SortKey = "games" | "winRate" | "recency";

export function DeckList({
  decks,
  currentDeckIdentityKey,
  imageByName,
}: {
  decks: PersonalAnalytics["byDeck"];
  currentDeckIdentityKey?: string | null;
  imageByName: Record<string, string | null>;
}) {
  const [sort, setSort] = useState<SortKey>("games");

  const sorted = useMemo(() => {
    const copy = [...decks];
    copy.sort((a, b) => {
      if (sort === "games") return b.games - a.games;
      if (sort === "winRate") return (b.winRate ?? -1) - (a.winRate ?? -1);
      return b.lastSeen.localeCompare(a.lastSeen);
    });
    return copy;
  }, [decks, sort]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["games", "Games"],
            ["winRate", "Win rate"],
            ["recency", "Recency"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSort(key)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              sort === key
                ? "bg-[var(--gold-soft)] text-[var(--gold)]"
                : "bg-white/[0.03] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            Sort by {label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {sorted.map((deck) => {
          const isCurrent = deck.deckIdentityKey === currentDeckIdentityKey;
          return (
            <article
              key={deck.deckIdentityKey}
              className={`surface p-5 transition-colors hover:bg-white/[0.02] ${
                isCurrent ? "ring-1 ring-[rgba(212,165,116,0.35)]" : ""
              }`}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <DeckStrip
                    names={deck.cards}
                    imageByName={(name) => imageByName[name] ?? null}
                    size="md"
                    markCurrent={isCurrent}
                  />
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--text-muted)]">
                    <span>{deck.archetype ?? "Archetype not inferred"}</span>
                    {deck.towerTroop ? <span>{deck.towerTroop}</span> : null}
                    {deck.averageElixir != null ? <span>{deck.averageElixir} elixir</span> : null}
                  </div>
                </div>
                <div className="w-full max-w-xs space-y-3">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <div className="text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">
                        Win rate
                      </div>
                      <div className="tabular text-2xl font-semibold">
                        {formatPct(deck.winRate)}
                      </div>
                    </div>
                    <SampleBadge wins={deck.wins} games={deck.games} />
                  </div>
                  <WinRateBar winRate={deck.winRate} wins={deck.wins} losses={deck.losses} />
                  <div className="grid grid-cols-2 gap-2 text-xs text-[var(--text-faint)]">
                    <div>First {formatDateTime(deck.firstSeen)}</div>
                    <div className="text-right">Last {formatDateTime(deck.lastSeen)}</div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
