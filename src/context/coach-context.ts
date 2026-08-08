import { buildPersonalAnalytics } from "../analytics/personal.js";
import type {
  BattlesFile,
  CardsFile,
  ContextFile,
  MetaFile,
  PersonalAnalytics,
  PlayerFile,
} from "../types/storage.js";
import type { ApiCardRef } from "../types/api.js";
import { normalizeBattle } from "../utils/battle-normalize.js";
import { averageElixir, cardLabel, inferArchetype, normalizeDeckCards } from "../utils/deck.js";
import { readJsonFile, writeJsonFile, writeTextFile } from "../utils/json-store.js";
import { DATA_FILES } from "../utils/paths.js";
import { buildPlayerSummary } from "../utils/player-summary.js";
import { formatRankedProgress } from "../utils/ranked.js";

function pct(rate: number | null): string {
  if (rate == null) return "n/a";
  return `${(rate * 100).toFixed(1)}%`;
}

function ownershipLabel(card: ApiCardRef): string | null {
  if (card.evolutionLevel === 1) return "Evo";
  if (card.evolutionLevel === 2) return "Hero";
  if (card.evolutionLevel === 3) return "Evo+Hero";
  return null;
}

function listCards(cards: ApiCardRef[] | undefined, ownershipSuffix = ""): string {
  if (!cards?.length) return "_None available_";
  return cards
    .map((card) => {
      const parts = [cardLabel(card)];
      const ownership = ownershipLabel(card);
      if (ownership) parts.push(`${ownership}${ownershipSuffix}`);
      return `- ${parts.join(" · ")}`;
    })
    .join("\n");
}

function topN<T>(items: T[], n: number): T[] {
  return items.slice(0, n);
}

function ensureBattlesNormalized(battles: BattlesFile): BattlesFile {
  return {
    ...battles,
    battles: battles.battles.map((stored) => ({
      ...stored,
      normalized:
        stored.normalized ??
        normalizeBattle(stored.raw, {
          id: stored.id,
          battleTimeIso: stored.battleTimeIso,
        }),
    })),
  };
}

function ensurePlayerSummary(player: PlayerFile): PlayerFile {
  if (player.summary) return player;
  return {
    ...player,
    summary: buildPlayerSummary(player.raw),
  };
}

export async function buildCoachContext(): Promise<{
  analytics: PersonalAnalytics;
  markdownPath: string;
}> {
  const playerRaw = await readJsonFile<PlayerFile>(DATA_FILES.player);
  const battlesRaw = await readJsonFile<BattlesFile>(DATA_FILES.battles);
  const cards = await readJsonFile<CardsFile>(DATA_FILES.cards);
  const meta = await readJsonFile<MetaFile>(DATA_FILES.meta);
  const context = await readJsonFile<ContextFile>(DATA_FILES.context);

  if (!playerRaw) {
    throw new Error("Missing data/player.json — run npm run sync:player (or npm run sync) first");
  }
  if (!battlesRaw) {
    throw new Error("Missing data/battles.json — run npm run sync:battles (or npm run sync) first");
  }

  const player = ensurePlayerSummary(playerRaw);
  const battles = ensureBattlesNormalized(battlesRaw);

  // Persist upgraded shapes when regenerating from local data only.
  await writeJsonFile(DATA_FILES.player, player);
  await writeJsonFile(DATA_FILES.battles, battles);

  const analytics = buildPersonalAnalytics(battles, {
    apiCurrentWinLoseStreak: player.summary.currentWinLoseStreak,
  });
  await writeJsonFile(DATA_FILES.analytics, analytics);

  const raw = player.raw;
  const summary = player.summary;
  const currentDeckCards = normalizeDeckCards(raw.currentDeck);
  const currentArchetype = inferArchetype(currentDeckCards);
  const avgElixir = averageElixir(raw.currentDeck);
  const now = new Date().toISOString();

  const collectionCount = raw.cards?.length ?? 0;
  const supportCount = raw.supportCards?.length ?? 0;
  const catalogCount = (cards?.raw.items.length ?? 0) + (cards?.raw.supportItems.length ?? 0);
  const deckChanges = analytics.deckUsageOverTime.filter((entry) => entry.changedFromPrevious);

  const lines: string[] = [];
  lines.push("# Clash Royale Coaching Context");
  lines.push("");
  lines.push(
    "This document is factual data for an LLM Clash Royale coach. It contains no coaching opinions.",
  );
  lines.push("");

  lines.push("# Player");
  lines.push("");
  lines.push(`- Tag: \`${summary.tag}\``);
  lines.push(`- Name: ${summary.name ?? "unknown"}`);
  if (summary.clan) {
    lines.push(`- Clan: ${summary.clan.name ?? "unknown"} (\`${summary.clan.tag ?? "?"}\`)`);
  } else {
    lines.push("- Clan: none");
  }
  lines.push(`- Arena: ${summary.arena ?? "unknown"}`);
  lines.push(
    `- Profile trophies: ${summary.trophies ?? "unknown"} (best: ${summary.bestTrophies ?? "unknown"})`,
  );
  lines.push(
    `- Lifetime (API profile): wins=${summary.wins ?? "n/a"}, losses=${summary.losses ?? "n/a"}, battles=${summary.battleCount ?? "n/a"}, threeCrownWins=${summary.threeCrownWins ?? "n/a"}`,
  );
  if (summary.currentWinLoseStreak != null) {
    lines.push(`- API currentWinLoseStreak: ${summary.currentWinLoseStreak}`);
  }
  lines.push(
    `- Derived streak from stored battles: ${analytics.streak.current.kind} x${analytics.streak.current.length}`,
  );
  if (summary.favouriteCard) {
    lines.push(`- Favourite card: ${summary.favouriteCard}`);
  }
  const polCurrent = formatRankedProgress(summary.pathOfLegend.current);
  if (polCurrent) {
    lines.push(`- Ranked / Path of Legend (current): ${polCurrent}`);
  }
  lines.push("");

  lines.push("# Current Deck");
  lines.push("");
  lines.push(listCards(raw.currentDeck));
  if (raw.currentDeckSupportCards?.length) {
    lines.push("");
    lines.push("Tower troop / support:");
    lines.push(listCards(raw.currentDeckSupportCards));
  }
  lines.push("");
  lines.push(`- Average elixir (from card elixirCost when present): ${avgElixir ?? "n/a"}`);
  lines.push(
    `- Archetype candidate (heuristic from win-condition cards only): ${currentArchetype ?? "not inferred"}`,
  );
  lines.push("");

  lines.push("# Card Collection");
  lines.push("");
  lines.push(`- Cards in player collection snapshot: ${collectionCount}`);
  lines.push(`- Support cards in player snapshot: ${supportCount}`);
  lines.push(`- Global catalog cards available in data/cards.json: ${catalogCount || "not synced"}`);
  lines.push("");
  if (raw.cards?.length) {
    lines.push("Owned cards (alphabetical; levels intentionally ignored):");
    lines.push(
      listCards(
        [...raw.cards].sort((a, b) => cardLabel(a).localeCompare(cardLabel(b))),
        " owned",
      ),
    );
    if (raw.supportCards?.length) {
      lines.push("");
      lines.push("Owned tower troops / support cards (alphabetical; levels intentionally ignored):");
      lines.push(
        listCards(
          [...raw.supportCards].sort((a, b) => cardLabel(a).localeCompare(cardLabel(b))),
          " owned",
        ),
      );
    }
  } else {
    lines.push("_No collection array present in player payload._");
  }
  lines.push("");

  lines.push("# Current Progress");
  lines.push("");
  lines.push(`- Current profile trophies: ${summary.trophies ?? "n/a"}`);
  lines.push(`- Best profile trophies: ${summary.bestTrophies ?? "n/a"}`);
  lines.push(
    `- Legacy trophy-road high score: ${summary.legacyTrophyRoadHighScore ?? "n/a"}`,
  );
  if (summary.pathOfLegend.best) {
    lines.push(`- Best Ranked season: ${formatRankedProgress(summary.pathOfLegend.best)}`);
  }
  if (summary.pathOfLegend.last) {
    lines.push(`- Last Ranked season: ${formatRankedProgress(summary.pathOfLegend.last)}`);
  }
  if (summary.sideModeProgress.length) {
    lines.push("- Side-mode progress keys present:");
    for (const mode of summary.sideModeProgress) {
      lines.push(
        `  - ${mode.key}: arena=${mode.arena ?? "n/a"}, trophies=${mode.trophies ?? "n/a"}, best=${mode.bestTrophies ?? "n/a"}`,
      );
    }
  }
  lines.push("");

  lines.push("# Recorded Battle History Summary");
  lines.push("");
  lines.push(
    `IMPORTANT: This project only knows about **${analytics.totalRecordedGames} locally stored battles** covering **${analytics.coverage.period}**. The official API returns only a short recent battle log (~30–40 battles). Older history exists only if this collector synced while those battles were still in the API window.`,
  );
  lines.push("");
  lines.push(`- Stored battles: ${analytics.totalRecordedGames}`);
  lines.push(
    `- Wins / losses / draws / unknown: ${analytics.wins} / ${analytics.losses} / ${analytics.draws} / ${analytics.unknownOutcomes}`,
  );
  lines.push(`- Win rate among decided games: ${pct(analytics.winRate)}`);
  lines.push(
    `- Competitive subset (PvP + pathOfLegend): ${analytics.competitivePerformance.games} games · WR ${pct(analytics.competitivePerformance.winRate)}`,
  );
  lines.push(`- Earliest stored battle: ${analytics.coverage.earliestBattleTime ?? "n/a"}`);
  lines.push(`- Latest stored battle: ${analytics.coverage.latestBattleTime ?? "n/a"}`);
  lines.push("");
  lines.push("By battle type:");
  for (const row of analytics.byBattleType) {
    lines.push(
      `- ${row.battleType}: ${row.games} games · W/L/D ${row.wins}/${row.losses}/${row.draws} · WR ${pct(row.winRate)}`,
    );
  }
  lines.push("");
  lines.push("By game mode:");
  if (analytics.byGameMode.length === 0) {
    lines.push("- _No battles_");
  } else {
    for (const row of analytics.byGameMode) {
      lines.push(
        `- ${row.gameMode}: ${row.games} games · W/L/D ${row.wins}/${row.losses}/${row.draws} · WR ${pct(row.winRate)}`,
      );
    }
  }
  lines.push("");

  lines.push("# Recent Performance");
  lines.push("");
  lines.push(
    `Compared using the most recent ${analytics.recentPerformance.windowSize} stored battles vs all ${analytics.totalRecordedGames} stored battles.`,
  );
  lines.push("");
  lines.push(
    `- Recent (${analytics.recentPerformance.windowSize}): W/L/D/U ${analytics.recentPerformance.wins}/${analytics.recentPerformance.losses}/${analytics.recentPerformance.draws}/${analytics.recentPerformance.unknownOutcomes} · WR ${pct(analytics.recentPerformance.winRate)}`,
  );
  lines.push(
    `- Long-term (all stored): W/L/D/U ${analytics.longTermPerformance.wins}/${analytics.longTermPerformance.losses}/${analytics.longTermPerformance.draws}/${analytics.longTermPerformance.unknownOutcomes} · WR ${pct(analytics.longTermPerformance.winRate)}`,
  );
  lines.push(
    `- Avg elixir leaked: overall ${analytics.elixirLeaked.averageOverall ?? "n/a"}, wins ${analytics.elixirLeaked.averageOnWins ?? "n/a"}, losses ${analytics.elixirLeaked.averageOnLosses ?? "n/a"}`,
  );
  lines.push("");
  if (analytics.rankedRatingDeltas.length) {
    lines.push("Ranked battles that include trophyChange (often wins only):");
    for (const point of topN([...analytics.rankedRatingDeltas].reverse(), 15)) {
      lines.push(
        `- ${point.battleTime} · Δ ${point.trophyChange >= 0 ? "+" : ""}${point.trophyChange} · outcome ${point.outcome} · league ${point.leagueNumber ?? "n/a"}`,
      );
    }
  } else {
    lines.push("_No ranked trophyChange values found in stored battles._");
  }
  if (!analytics.trophyProgression.length) {
    lines.push(
      "_Absolute trophy progression unavailable: stored battles lack startingTrophies on Ranked matches._",
    );
  }
  lines.push("");

  lines.push("# Deck Performance");
  lines.push("");
  if (analytics.byDeck.length === 0) {
    lines.push("_No decks found in stored battles._");
  } else {
    for (const deck of topN(analytics.byDeck, 15)) {
      lines.push(
        `- ${deck.cards.join(", ")}` +
          (deck.towerTroop ? ` || ${deck.towerTroop}` : "") +
          ` — ${deck.games} games · W/L/D ${deck.wins}/${deck.losses}/${deck.draws} · WR ${pct(deck.winRate)}` +
          (deck.archetype ? ` · ${deck.archetype}` : "") +
          ` · first ${deck.firstSeen} · last ${deck.lastSeen}`,
      );
    }
  }
  lines.push("");
  lines.push(`Observed deck changes between consecutive stored battles: ${deckChanges.length}`);
  for (const change of topN([...deckChanges].reverse(), 10)) {
    lines.push(`- ${change.battleTime}: switched to ${change.cards.join(", ")}`);
  }
  lines.push("");

  lines.push("# Matchup / Opponent Patterns");
  lines.push("");
  lines.push("Performance against opponent archetypes (heuristic):");
  if (analytics.againstArchetypes.length === 0) {
    lines.push("_No opponent archetypes inferred._");
  } else {
    for (const row of topN(analytics.againstArchetypes, 15)) {
      lines.push(
        `- ${row.archetype}: ${row.wins}/${row.games} · W/L/D ${row.wins}/${row.losses}/${row.draws} · WR ${pct(row.winRate)}`,
      );
    }
  }
  lines.push("");
  lines.push("Performance against recurring opponent decks (exact deck + tower troop):");
  if (analytics.againstOpponentDecks.length === 0) {
    lines.push("_No opponent decks recorded._");
  } else {
    for (const row of topN(analytics.againstOpponentDecks, 15)) {
      lines.push(
        `- ${row.cards.join(", ")}` +
          (row.towerTroop ? ` || ${row.towerTroop}` : "") +
          ` — ${row.wins}/${row.games} · W/L/D ${row.wins}/${row.losses}/${row.draws} · WR ${pct(row.winRate)}`,
      );
    }
  }
  lines.push("");
  lines.push("Performance against individual opponent cards (card present in opponent deck):");
  for (const row of topN(analytics.againstOpponentCards, 20)) {
    lines.push(
      `- ${row.card}: ${row.wins}/${row.games} · W/L/D ${row.wins}/${row.losses}/${row.draws} · WR ${pct(row.winRate)}`,
    );
  }
  lines.push("");

  lines.push("# Frequent Opponent Cards");
  lines.push("");
  for (const row of topN(analytics.recurringOpponentCards, 25)) {
    lines.push(
      `- ${row.card}: ${row.appearances} appearances (${pct(row.appearanceRate)} of battles with opponent decks)`,
    );
  }
  lines.push("");

  lines.push("# Current Meta Sample");
  lines.push("");
  if (!meta) {
    lines.push("_Meta sample not synced yet. Run `npm run sync:meta`._");
  } else {
    lines.push(`- ${meta.disclaimer ?? "Local top-player sample only."}`);
    lines.push(`- Leaderboard source used: \`${meta.leaderboardSource}\``);
    lines.push(`- Leaderboard preference: \`${meta.leaderboardPreference ?? "n/a"}\``);
    lines.push(`- Leaderboard entries stored: ${meta.leaderboard.items.length}`);
    lines.push(`- Sample size requested: ${meta.derived.sampleSizeRequested}`);
    lines.push(`- Profiles fetched: ${meta.derived.sampleSizeFetched}`);
    lines.push(`- Failed samples: ${meta.failedSamples.length}`);
    lines.push(`- Meta updated at: ${meta.updatedAt}`);
    lines.push("");
    lines.push("Most common cards among sampled top players:");
    for (const row of topN(meta.derived.commonlyUsedCards, 25)) {
      lines.push(
        `- ${row.name}: ${row.count}/${meta.derived.sampleSizeFetched} (${pct(row.usageRate)})`,
      );
    }
    lines.push("");
    lines.push("Most common exact decks among sampled top players:");
    for (const row of topN(meta.derived.commonlyUsedDecks, 15)) {
      lines.push(
        `- ${row.cards.join(", ")}` +
          (row.towerTroop ? ` || ${row.towerTroop}` : "") +
          ` — ${row.count} players (${pct(row.usageRate)})` +
          (row.archetypeCandidate ? ` · archetype candidate: ${row.archetypeCandidate}` : ""),
      );
    }
    lines.push("");
    lines.push("Archetype candidates inferred only when a clear win-condition card set matched:");
    if (meta.derived.archetypeCandidates.length === 0) {
      lines.push("- _None inferred_");
    } else {
      for (const row of topN(meta.derived.archetypeCandidates, 20)) {
        lines.push(
          `- ${row.archetype}: ${row.count}/${meta.derived.sampleSizeFetched} (${pct(row.usageRate)})`,
        );
      }
    }
  }
  lines.push("");

  lines.push("# Dashboard Context Extras");
  lines.push("");
  if (!context) {
    lines.push("_Context extras not synced yet (chests/events/clan). They are collected during full `npm run sync`._");
  } else {
    lines.push(`- Upcoming chests: ${context.upcomingChests.items.length} listed`);
    lines.push(`- Events fetched: ${context.events.items.length}`);
    lines.push(`- Clan tag: ${context.clan.tag ?? "none"}`);
    lines.push(`- Side-mode leaderboards listed: ${context.leaderboards.items.length}`);
  }
  lines.push("");

  lines.push("# Data Coverage");
  lines.push("");
  lines.push(`- Player profile last updated: ${player.updatedAt}`);
  lines.push(`- Battle store last updated: ${battles.updatedAt}`);
  lines.push(`- Cards catalog last updated: ${cards?.updatedAt ?? "not synced"}`);
  lines.push(`- Meta sample last updated: ${meta?.updatedAt ?? "not synced"}`);
  lines.push(`- Context extras last updated: ${context?.updatedAt ?? "not synced"}`);
  lines.push(`- Stored battle count: ${analytics.totalRecordedGames}`);
  lines.push(`- Stored battle period: ${analytics.coverage.period}`);
  for (const limitation of analytics.dataLimitations) {
    lines.push(`- Limitation: ${limitation}`);
  }
  lines.push("");

  lines.push("# Last Updated");
  lines.push("");
  lines.push(`- Context generated at: ${now}`);
  lines.push(`- Analytics JSON: \`${DATA_FILES.analytics}\``);
  lines.push(`- Player: \`${DATA_FILES.player}\``);
  lines.push(`- Battles: \`${DATA_FILES.battles}\``);
  lines.push(`- Cards: \`${DATA_FILES.cards}\``);
  lines.push(`- Meta: \`${DATA_FILES.meta}\``);
  lines.push(`- Context: \`${DATA_FILES.context}\``);
  lines.push("");

  const markdown = `${lines.join("\n")}\n`;
  await writeTextFile(DATA_FILES.coachContext, markdown);

  const limitationsDoc = [
    "# Clash Royale API — Data Limitations",
    "",
    "Generated for the local dashboard. Do not invent metrics the API cannot provide.",
    "",
    ...analytics.dataLimitations.map((line) => `- ${line}`),
    "",
    "## Endpoints used",
    "",
    "- `GET /players/{tag}` — profile, deck, collection, Ranked season results",
    "- `GET /players/{tag}/battlelog` — recent battles only (~30–40)",
    "- `GET /players/{tag}/upcomingchests` — notable upcoming chests",
    "- `GET /cards` — global card catalog + tower troops",
    "- `GET /events` — current events",
    "- `GET /clans/{tag}` + `/currentriverrace` — clan / river race context when available",
    "- `GET /leaderboards` — side-mode leaderboard catalog",
    "- `GET /locations/global/pathoflegend/players` — Ranked meta sampling (preferred)",
    "- `GET /locations/global/rankings/players` — Trophy Road fallback",
    "",
    "## Intentionally not used / unavailable",
    "",
    "- Card levels are stored in raw payloads but ignored in dashboard analytics.",
    "- `/challenges` is currently undocumented / notFound.",
    "- Season trophy rankings (`/seasons/{id}/rankings/players`) appear broken.",
    "- Full lifetime battle history is not available from the official API.",
    "- Absolute Ranked rating time-series cannot be reconstructed reliably from battlelog alone.",
    "",
    `Last generated: ${now}`,
    "",
  ].join("\n");
  await writeTextFile(DATA_FILES.limitations, limitationsDoc);

  console.log(`Wrote coaching context → ${DATA_FILES.coachContext}`);
  console.log(`Wrote analytics JSON → ${DATA_FILES.analytics}`);
  console.log(`Wrote API limitations → ${DATA_FILES.limitations}`);

  return { analytics, markdownPath: DATA_FILES.coachContext };
}
