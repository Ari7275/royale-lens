"use client";

import { useMemo, useState } from "react";
import { DeckStrip } from "@/components/cards/deck-strip";
import { Drawer } from "@/components/ui/drawer";
import { OutcomeBadge, OutcomeDot } from "@/components/ui/outcome";
import type { NormalizedBattle } from "@/lib/types/dashboard";
import {
  cn,
  displayPlayerName,
  formatBattleMode,
  formatDateTime,
} from "@/lib/utils";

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
  if (filters.result !== "all" && battle.outcome !== filters.result)
    return false;
  if (
    filters.mode !== "all" &&
    (battle.gameMode ?? battle.type) !== filters.mode
  )
    return false;
  if (filters.deck !== "all" && battle.me.deckIdentityKey !== filters.deck)
    return false;
  if (filters.query.trim()) {
    const q = filters.query.trim().toLowerCase();
    const hay = [
      battle.opponent.name,
      battle.opponent.tag,
      battle.gameMode,
      battle.type,
      formatBattleMode(battle.gameMode, battle.type),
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
    for (const b of battles)
      set.add(b.normalized.gameMode ?? b.normalized.type);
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
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(
    () => battles.filter((b) => matchesFilters(b.normalized, filters)),
    [battles, filters],
  );

  const selected = filtered.find((b) => b.id === selectedId) ?? null;

  return (
    <div className="space-y-4">
      <div className="surface p-3 sm:p-4">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium tracking-[0.12em] text-[var(--text-faint)] uppercase">
              Search
            </span>
            <input
              value={filters.query}
              onChange={(e) =>
                setFilters((f) => ({ ...f, query: e.target.value }))
              }
              placeholder="Opponent, card, mode…"
              className="h-10 w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 text-sm outline-none transition-colors focus:border-[var(--border-strong)]"
            />
          </label>
          <FilterSelect
            label="Result"
            value={filters.result}
            onChange={(value) =>
              setFilters((f) => ({ ...f, result: value as Filters["result"] }))
            }
            options={[
              { value: "all", label: "All results" },
              { value: "win", label: "Wins" },
              { value: "loss", label: "Losses" },
            ]}
          />
          <FilterSelect
            label="Mode"
            value={filters.mode}
            onChange={(value) => setFilters((f) => ({ ...f, mode: value }))}
            options={[
              { value: "all", label: "All modes" },
              ...modes.map((mode) => ({
                value: mode,
                label: formatBattleMode(mode),
              })),
            ]}
          />
          <FilterSelect
            label="Your deck"
            value={filters.deck}
            onChange={(value) => setFilters((f) => ({ ...f, deck: value }))}
            options={[
              { value: "all", label: "All decks" },
              ...decks.map(([key, cards]) => ({
                value: key,
                label:
                  cards.slice(0, 3).join(", ") + (cards.length > 3 ? "…" : ""),
              })),
            ]}
          />
        </div>
        <div className="mt-3 text-xs text-[var(--text-faint)]">
          Showing {filtered.length} of {battles.length} stored battles
        </div>
      </div>

      <div className="surface overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-[var(--text-muted)]">
            No battles match these filters.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {filtered.map((battle) => {
              const n = battle.normalized;
              const active = selectedId === battle.id;
              return (
                <li key={battle.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(battle.id)}
                    className={cn(
                      "flex w-full flex-col gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[var(--bg-hover)] sm:flex-row sm:items-center",
                      active && "bg-[var(--accent-soft)]/40",
                    )}
                  >
                   <div className="flex w-full justify-between">
                      <div className="flex min-w-[11rem] shrink-0 items-start gap-2.5">
                        <OutcomeDot outcome={n.outcome} />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <OutcomeBadge outcome={n.outcome} compact />
                            <span className="text-xs text-[var(--text-faint)]">
                              {formatDateTime(n.battleTimeIso)}
                            </span>
                          </div>
                          <div className="mt-1 text-sm font-medium">
                            vs{" "}
                            {displayPlayerName(n.opponent.name, n.opponent.tag)}
                          </div>
                          <div className="mt-0.5 text-xs text-[var(--text-faint)]">
                            {formatBattleMode(n.gameMode, n.type)}
                            {n.me.crowns != null && n.opponent.crowns != null
                              ? ` · ${n.me.crowns}–${n.opponent.crowns}`
                              : ""}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-3 sm:ml-auto">
                        <DeckStrip
                          cards={n.me.cards}
                          size="xs"
                          markCurrent={
                            n.me.deckIdentityKey === currentDeckIdentityKey
                          }
                        />
                        <DeckStrip cards={n.opponent.cards} size="xs" />
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={
          selected
            ? `vs ${displayPlayerName(selected.normalized.opponent.name, selected.normalized.opponent.tag)}`
            : "Battle"
        }
        description={
          selected
            ? `${formatDateTime(selected.normalized.battleTimeIso)} · ${formatBattleMode(selected.normalized.gameMode, selected.normalized.type)}`
            : undefined
        }
        wide
      >
        {selected ? <BattleDetail battle={selected.normalized} /> : null}
      </Drawer>
    </div>
  );
}

function BattleDetail({ battle }: { battle: NormalizedBattle }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <OutcomeBadge outcome={battle.outcome} />
        {battle.me.crowns != null && battle.opponent.crowns != null ? (
          <span className="tabular text-sm font-semibold">
            {battle.me.crowns}–{battle.opponent.crowns}
          </span>
        ) : null}
        {battle.arena ? (
          <span className="text-sm text-[var(--text-muted)]">
            {battle.arena}
          </span>
        ) : null}
      </div>

      <div className="space-y-3">
        <div className="text-[11px] font-medium tracking-[0.12em] text-[var(--text-faint)] uppercase">
          Your deck
        </div>
        <DeckStrip cards={battle.me.cards} size="md" />
        <div className="text-xs text-[var(--text-muted)]">
          {[
            battle.me.archetype,
            battle.me.averageElixir != null
              ? `${battle.me.averageElixir} elixir`
              : null,
            battle.me.towerTroop,
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>

      <div className="space-y-3">
        <div className="text-[11px] font-medium tracking-[0.12em] text-[var(--text-faint)] uppercase">
          Opponent deck
        </div>
        <DeckStrip cards={battle.opponent.cards} size="md" />
        <div className="text-xs text-[var(--text-muted)]">
          {[
            battle.opponent.archetype,
            battle.opponent.averageElixir != null
              ? `${battle.opponent.averageElixir} elixir`
              : null,
            battle.opponent.towerTroop,
            battle.opponent.clanName,
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <Detail term="Type" value={formatBattleMode(null, battle.type)} />
        <Detail
          term="Mode"
          value={battle.gameMode ? formatBattleMode(battle.gameMode) : "—"}
        />
        <Detail
          term="League"
          value={
            battle.leagueNumber != null ? String(battle.leagueNumber) : "—"
          }
        />
        <Detail
          term="Trophy Δ"
          value={
            battle.me.trophyChange != null
              ? `${battle.me.trophyChange > 0 ? "+" : ""}${battle.me.trophyChange}`
              : "—"
          }
        />
      </dl>
    </div>
  );
}

function Detail({ term, value }: { term: string; value: string }) {
  return (
    <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2">
      <dt className="text-[10px] tracking-[0.12em] text-[var(--text-faint)] uppercase">
        {term}
      </dt>
      <dd className="mt-1 font-medium">{value}</dd>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium tracking-[0.12em] text-[var(--text-faint)] uppercase">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 text-sm outline-none transition-colors focus:border-[var(--border-strong)]"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
