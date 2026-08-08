"use client";

import { useMemo, useState } from "react";
import { DeckStrip } from "@/components/cards/deck-strip";
import { OutcomeBadge } from "@/components/ui/outcome";
import type { NormalizedBattle } from "@/lib/types/dashboard";
import { displayPlayerName, formatDateTime } from "@/lib/utils";

type BattleListItem = {
  id: string;
  battleTimeIso: string;
  normalized: NormalizedBattle;
};

type Filters = {
  result: "all" | "win" | "loss";
  mode: string;
  deck: string;
  query: string;
};

function matchesFilters(battle: NormalizedBattle, filters: Filters): boolean {
  if (filters.result !== "all" && battle.outcome !== filters.result) return false;
  if (filters.mode !== "all" && (battle.gameMode ?? battle.type) !== filters.mode) return false;
  if (filters.deck !== "all" && battle.me.deckIdentityKey !== filters.deck) return false;
  if (filters.query.trim()) {
    const q = filters.query.trim().toLowerCase();
    const hay = [
      battle.opponent.name,
      battle.opponent.tag,
      battle.gameMode,
      battle.type,
      ...battle.me.cardNames,
      ...battle.opponent.cardNames,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

export function BattleExplorer({
  battles,
  currentDeckIdentityKey,
}: {
  battles: BattleListItem[];
  currentDeckIdentityKey?: string | null;
}) {
  const modes = useMemo(() => {
    const set = new Set<string>();
    for (const b of battles) set.add(b.normalized.gameMode ?? b.normalized.type);
    return [...set].sort();
  }, [battles]);

  const decks = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const b of battles) {
      if (!b.normalized.me.deckIdentityKey) continue;
      map.set(b.normalized.me.deckIdentityKey, b.normalized.me.cardNames);
    }
    return [...map.entries()];
  }, [battles]);

  const [filters, setFilters] = useState<Filters>({
    result: "all",
    mode: "all",
    deck: "all",
    query: "",
  });
  const [selectedId, setSelectedId] = useState<string | null>(battles[0]?.id ?? null);

  const filtered = useMemo(
    () => battles.filter((b) => matchesFilters(b.normalized, filters)),
    [battles, filters],
  );

  const selected =
    filtered.find((b) => b.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="space-y-4">
      <div className="surface grid gap-3 p-4 md:grid-cols-4">
        <label className="block text-sm">
          <span className="mb-1.5 block text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">
            Search
          </span>
          <input
            value={filters.query}
            onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
            placeholder="Opponent, card, mode…"
            className="w-full rounded-xl border border-[var(--border)] bg-white/[0.03] px-3 py-2 text-sm outline-none transition focus:border-[rgba(212,165,116,0.45)]"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">
            Result
          </span>
          <select
            value={filters.result}
            onChange={(e) =>
              setFilters((f) => ({ ...f, result: e.target.value as Filters["result"] }))
            }
            className="w-full rounded-xl border border-[var(--border)] bg-[#14171f] px-3 py-2 text-sm outline-none"
          >
            <option value="all">All</option>
            <option value="win">Wins</option>
            <option value="loss">Losses</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">
            Mode
          </span>
          <select
            value={filters.mode}
            onChange={(e) => setFilters((f) => ({ ...f, mode: e.target.value }))}
            className="w-full rounded-xl border border-[var(--border)] bg-[#14171f] px-3 py-2 text-sm outline-none"
          >
            <option value="all">All modes</option>
            {modes.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">
            Deck
          </span>
          <select
            value={filters.deck}
            onChange={(e) => setFilters((f) => ({ ...f, deck: e.target.value }))}
            className="w-full rounded-xl border border-[var(--border)] bg-[#14171f] px-3 py-2 text-sm outline-none"
          >
            <option value="all">All decks</option>
            {decks.map(([key, cards]) => (
              <option key={key} value={key}>
                {cards.slice(0, 3).join(", ")}
                {key === currentDeckIdentityKey ? " (current)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="text-sm text-[var(--text-muted)]">
        Showing <span className="tabular text-[var(--text)]">{filtered.length}</span> of{" "}
        <span className="tabular text-[var(--text)]">{battles.length}</span> battles
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="surface divide-y divide-[var(--border)] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-[var(--text-muted)]">
              No battles match these filters.
            </div>
          ) : (
            filtered.map((battle) => {
              const n = battle.normalized;
              const active = selected?.id === battle.id;
              return (
                <button
                  key={battle.id}
                  type="button"
                  onClick={() => setSelectedId(battle.id)}
                  className={`flex w-full flex-col gap-3 px-4 py-4 text-left transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    active ? "bg-[var(--gold-soft)]" : "hover:bg-white/[0.025]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <OutcomeBadge outcome={n.outcome} />
                      <span className="text-sm text-[var(--text-muted)]">
                        {formatDateTime(n.battleTimeIso)}
                      </span>
                      <span className="text-xs text-[var(--text-faint)]">
                        {n.gameMode ?? n.type}
                      </span>
                    </div>
                    <div className="mt-1.5 truncate text-sm">
                      vs {displayPlayerName(n.opponent.name, n.opponent.tag)}
                      {n.me.crowns != null && n.opponent.crowns != null
                        ? ` · ${n.me.crowns}–${n.opponent.crowns}`
                        : ""}
                    </div>
                  </div>
                  <DeckStrip cards={n.opponent.cards} size="sm" />
                </button>
              );
            })
          )}
        </div>

        <div className="surface p-5">
          {selected ? (
            <BattleDetail battle={selected.normalized} />
          ) : (
            <div className="py-16 text-center text-sm text-[var(--text-muted)]">
              Select a battle to inspect details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BattleDetail({ battle }: { battle: NormalizedBattle }) {
  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <OutcomeBadge outcome={battle.outcome} />
          <span className="text-sm text-[var(--text-muted)]">
            {formatDateTime(battle.battleTimeIso)}
          </span>
        </div>
        <h3 className="mt-3 text-xl font-semibold tracking-tight">
          vs {displayPlayerName(battle.opponent.name, battle.opponent.tag)}
        </h3>
        <div className="mt-2 space-y-1 text-sm text-[var(--text-muted)]">
          <div>{battle.gameMode ?? battle.type}</div>
          {battle.opponent.tag ? <div className="tabular">{battle.opponent.tag}</div> : null}
          {battle.opponent.clanName ? <div>{battle.opponent.clanName}</div> : null}
          {battle.leagueNumber != null ? <div>Ranked league {battle.leagueNumber}</div> : null}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Metric label="Crowns" value={`${battle.me.crowns ?? "—"}–${battle.opponent.crowns ?? "—"}`} />
        <Metric
          label="Elixir leaked"
          value={
            battle.me.elixirLeaked == null ? "—" : battle.me.elixirLeaked.toFixed(1)
          }
        />
        <Metric
          label="Δ rating"
          value={
            battle.me.trophyChange == null
              ? "—"
              : `${battle.me.trophyChange > 0 ? "+" : ""}${battle.me.trophyChange}`
          }
        />
      </div>

      <div>
        <div className="mb-2 text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">
          Your deck
        </div>
        <DeckStrip cards={battle.me.cards} size="md" />
        <div className="mt-2 text-sm text-[var(--text-muted)]">
          {battle.me.archetype ?? "Archetype not inferred"}
          {battle.me.towerTroop ? ` · ${battle.me.towerTroop}` : ""}
          {battle.me.averageElixir != null ? ` · ${battle.me.averageElixir} elixir` : ""}
        </div>
      </div>

      <div>
        <div className="mb-2 text-[11px] tracking-[0.14em] text-[var(--text-faint)] uppercase">
          Opponent deck
        </div>
        <DeckStrip cards={battle.opponent.cards} size="md" />
        <div className="mt-2 text-sm text-[var(--text-muted)]">
          {battle.opponent.archetype ?? "Archetype not inferred"}
          {battle.opponent.towerTroop ? ` · ${battle.opponent.towerTroop}` : ""}
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-soft px-3 py-3">
      <div className="text-[10px] tracking-[0.14em] text-[var(--text-faint)] uppercase">{label}</div>
      <div className="mt-1 tabular text-sm font-semibold">{value}</div>
    </div>
  );
}
