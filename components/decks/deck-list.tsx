"use client";

import { useMemo, useState } from "react";
import { DeckStrip } from "@/components/cards/deck-strip";
import { SampleSizeIndicator } from "@/components/ui/sample-size";
import { WinRateBar } from "@/components/ui/outcome";
import type { PersonalAnalytics } from "@/lib/types/dashboard";
import { cn, formatDateTime, formatPct } from "@/lib/utils";
import { sampleSizeInfo } from "@/lib/analytics/sample";

type DeckRow = PersonalAnalytics["byDeck"][number];
type SortKey = "games" | "winRate" | "recent";

export function DeckList({
  decks,
  imageMap,
  currentDeckIdentityKey,
}: {
  decks: DeckRow[];
  imageMap: Record<string, string | null | undefined>;
  currentDeckIdentityKey?: string | null;
}) {
  const [sort, setSort] = useState<SortKey>("games");
  const [minGames, setMinGames] = useState(0);

  const sorted = useMemo(() => {
    const filtered = decks.filter((d) => d.games >= minGames);
    return [...filtered].sort((a, b) => {
      if (sort === "winRate") return (b.winRate ?? -1) - (a.winRate ?? -1);
      if (sort === "recent") return b.lastSeen.localeCompare(a.lastSeen);
      return b.games - a.games;
    });
  }, [decks, minGames, sort]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-0.5">
          {(
            [
              ["games", "Most played"],
              ["winRate", "Win rate"],
              ["recent", "Recent"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setSort(value)}
              className={cn(
                "rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors",
                sort === value
                  ? "bg-[var(--bg-panel)] text-[var(--text)] shadow-[var(--shadow-sm)]"
                  : "text-[var(--text-faint)] hover:text-[var(--text-muted)]",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          Min games
          <select
            value={minGames}
            onChange={(e) => setMinGames(Number(e.target.value))}
            className="h-9 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-sm"
          >
            <option value={0}>Any</option>
            <option value={3}>3+</option>
            <option value={5}>5+</option>
            <option value={10}>10+</option>
          </select>
        </label>
      </div>

      <div className="space-y-3">
        {sorted.map((deck) => {
          const current = deck.deckIdentityKey === currentDeckIdentityKey;
          const sample = sampleSizeInfo(deck.games);
          return (
            <article
              key={deck.deckIdentityKey}
              className={cn(
                "surface p-4 transition-colors sm:p-5",
                current && "ring-1 ring-[var(--accent)]/35",
              )}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {current ? (
                      <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-[var(--accent-text)] uppercase">
                        Current
                      </span>
                    ) : null}
                    <span className="text-sm text-[var(--text-muted)]">
                      {[deck.archetype, deck.averageElixir != null ? `${deck.averageElixir} elixir` : null, deck.towerTroop]
                        .filter(Boolean)
                        .join(" · ") || "Deck"}
                    </span>
                  </div>
                  <div className="mt-3">
                    <DeckStrip
                      names={deck.cards}
                      imageByName={(name) => imageMap[name]}
                      size="sm"
                    />
                  </div>
                  <div className="mt-3 text-xs text-[var(--text-faint)]">
                    First {formatDateTime(deck.firstSeen)} · Last {formatDateTime(deck.lastSeen)}
                  </div>
                </div>
                <div className="w-full max-w-[12rem] space-y-2 lg:text-right">
                  <div
                    className={cn(
                      "tabular text-2xl font-semibold tracking-tight",
                      sample.tier === "low" ? "text-[var(--text-muted)]" : "text-[var(--text)]",
                    )}
                  >
                    {formatPct(deck.winRate)}
                  </div>
                  <SampleSizeIndicator games={deck.games} wins={deck.wins} showRecord />
                  <WinRateBar rate={deck.winRate} muted={sample.tier === "low"} />
                </div>
              </div>
            </article>
          );
        })}
        {!sorted.length ? (
          <div className="surface px-5 py-10 text-center text-sm text-[var(--text-muted)]">
            No decks match this filter.
          </div>
        ) : null}
      </div>
    </div>
  );
}
