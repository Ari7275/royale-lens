"use client";

import { useMemo, useState } from "react";
import { DeckStrip } from "@/components/cards/deck-strip";
import { Drawer } from "@/components/ui/drawer";
import type { MetaFile } from "@/lib/types/dashboard";
import { cn, displayPlayerName, formatNumber, formatRelativeTime } from "@/lib/utils";

export function MetaExplorer({
  meta,
  imageMap,
}: {
  meta: MetaFile;
  imageMap: Record<string, string | null | undefined>;
}) {
  const imageByName = (name: string) => imageMap[name];
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const players = useMemo(() => {
    const q = query.trim().toLowerCase();
    return meta.sampledPlayers
      .filter((p) => {
        if (!q) return true;
        return [p.name, p.tag, p.archetype, p.deckKey]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (a.rank ?? 9999) - (b.rank ?? 9999));
  }, [meta.sampledPlayers, query]);

  const selected = meta.sampledPlayers.find((p) => p.tag === selectedTag) ?? null;
  const leaderboard = meta.leaderboard.items.slice(0, 25);

  return (
    <div className="space-y-6">
      <section className="surface overflow-hidden">
        <div className="border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-[15px] font-semibold tracking-tight">Official leaderboard snapshot</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Ranked observations from the official API ({meta.leaderboardSource}). This is a capture,
            not a live feed.
          </p>
        </div>
        <div className="divide-y divide-[var(--border)]">
          {leaderboard.map((row) => (
            <button
              key={`${row.tag}-${row.rank}`}
              type="button"
              onClick={() => setSelectedTag(row.tag)}
              className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-[var(--bg-hover)]"
            >
              <div className="tabular w-10 text-sm font-semibold text-[var(--text-faint)]">
                #{row.rank ?? "—"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">
                  {displayPlayerName(row.name, row.tag)}
                </div>
                <div className="truncate text-xs text-[var(--text-faint)]">{row.tag}</div>
              </div>
              <div className="text-right text-sm">
                <div className="tabular font-medium">
                  {formatNumber(row.eloRating ?? row.trophies)}
                </div>
                <div className="text-[11px] text-[var(--text-faint)]">
                  {row.eloRating != null ? "Elo" : "Trophies"}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight">Players to study</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Lean deck observations from RoyaleLens sampling — not full RoyaleAPI-scale stats.
            </p>
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search players or decks…"
            className="h-10 w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-panel)] px-3 text-sm sm:max-w-xs"
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {players.slice(0, 24).map((player) => (
            <button
              key={player.tag}
              type="button"
              onClick={() => setSelectedTag(player.tag)}
              className={cn(
                "surface p-4 text-left transition-colors hover:bg-[var(--bg-hover)]",
                selectedTag === player.tag && "ring-1 ring-[var(--accent)]/40",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">
                    {displayPlayerName(player.name, player.tag)}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--text-faint)]">
                    #{player.rank ?? "—"} · {player.tag}
                  </div>
                </div>
                <div className="text-right text-xs text-[var(--text-muted)]">
                  <div className="tabular font-medium text-[var(--text)]">
                    {formatNumber(player.eloRating ?? player.trophies)}
                  </div>
                  <div>{player.archetype ?? "—"}</div>
                </div>
              </div>
              <div className="mt-3">
                <DeckStrip
                  names={
                    player.currentDeck
                      ?.map((c) => c.name)
                      .filter((n): n is string => typeof n === "string") ?? []
                  }
                  imageByName={imageByName}
                  size="xs"
                />
              </div>
            </button>
          ))}
        </div>
      </section>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedTag(null)}
        title={selected ? displayPlayerName(selected.name, selected.tag) : "Player"}
        description={selected ? `${selected.tag} · observed competitive player` : undefined}
        wide
      >
        {selected ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <Stat term="Rank" value={selected.rank != null ? `#${selected.rank}` : "—"} />
              <Stat
                term="Rating"
                value={formatNumber(selected.eloRating ?? selected.trophies)}
              />
              <Stat term="Archetype" value={selected.archetype ?? "—"} />
              <Stat
                term="Avg elixir"
                value={selected.averageElixir != null ? String(selected.averageElixir) : "—"}
              />
            </div>
            <div>
              <div className="text-[11px] font-medium tracking-[0.12em] text-[var(--text-faint)] uppercase">
                Observed deck
              </div>
              <div className="mt-3">
                <DeckStrip
                  names={
                    selected.currentDeck
                      ?.map((c) => c.name)
                      .filter((n): n is string => typeof n === "string") ?? []
                  }
                  imageByName={imageByName}
                  size="md"
                />
              </div>
              <div className="mt-2 text-xs text-[var(--text-muted)]">
                Tower troop:{" "}
                {selected.currentDeckSupportCards?.[0]?.name ?? "none recorded"}
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-faint)]">
              Observed {formatRelativeTime(selected.fetchedAt)}. This is a RoyaleLens sample row from
              an official leaderboard capture — not a selectable primary account, and not a complete
              meta database.
            </p>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

function Stat({ term, value }: { term: string; value: string }) {
  return (
    <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2">
      <div className="text-[10px] tracking-[0.12em] text-[var(--text-faint)] uppercase">{term}</div>
      <div className="mt-1 text-sm font-medium">{value}</div>
    </div>
  );
}
