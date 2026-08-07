import { buildPersonalAnalytics } from "../analytics/personal.js";
import type {
  BattlesFile,
  CardsFile,
  MetaFile,
  PersonalAnalytics,
  PlayerFile,
} from "../types/storage.js";
import type { ApiCardRef } from "../types/api.js";
import { averageElixir, cardLabel, inferArchetype, normalizeDeckCards } from "../utils/deck.js";
import { readJsonFile, writeJsonFile, writeTextFile } from "../utils/json-store.js";
import { DATA_FILES } from "../utils/paths.js";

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

export async function buildCoachContext(): Promise<{
  analytics: PersonalAnalytics;
  markdownPath: string;
}> {
  const player = await readJsonFile<PlayerFile>(DATA_FILES.player);
  const battles = await readJsonFile<BattlesFile>(DATA_FILES.battles);
  const cards = await readJsonFile<CardsFile>(DATA_FILES.cards);
  const meta = await readJsonFile<MetaFile>(DATA_FILES.meta);

  if (!player) {
    throw new Error("Missing data/player.json — run npm run sync:player (or npm run sync) first");
  }
  if (!battles) {
    throw new Error("Missing data/battles.json — run npm run sync:battles (or npm run sync) first");
  }

  const analytics = buildPersonalAnalytics(battles);
  await writeJsonFile(DATA_FILES.analytics, analytics);

  const raw = player.raw;
  const currentDeckCards = normalizeDeckCards(raw.currentDeck);
  const currentArchetype = inferArchetype(currentDeckCards);
  const avgElixir = averageElixir(raw.currentDeck);
  const now = new Date().toISOString();

  const collectionCount = raw.cards?.length ?? 0;
  const supportCount = raw.supportCards?.length ?? 0;
  const catalogCount = (cards?.raw.items.length ?? 0) + (cards?.raw.supportItems.length ?? 0);

  const deckChanges = analytics.deckChangesOverTime.filter((entry) => entry.changedFromPrevious);

  const lines: string[] = [];
  lines.push("# Clash Royale Coaching Context");
  lines.push("");
  lines.push(
    "This document is factual data for an LLM Clash Royale coach. It contains no coaching opinions.",
  );
  lines.push("");

  lines.push("# Player");
  lines.push("");
  lines.push(`- Tag: \`${raw.tag}\``);
  lines.push(`- Name: ${raw.name ?? "unknown"}`);
  if (raw.clan) {
    lines.push(`- Clan: ${raw.clan.name ?? "unknown"} (\`${raw.clan.tag ?? "?"}\`)`);
  } else {
    lines.push("- Clan: none");
  }
  lines.push(`- Arena: ${raw.arena?.name ?? "unknown"}`);
  lines.push(`- Trophies: ${raw.trophies ?? "unknown"} (best: ${raw.bestTrophies ?? "unknown"})`);
  lines.push(
    `- Lifetime (API profile): wins=${raw.wins ?? "n/a"}, losses=${raw.losses ?? "n/a"}, battles=${raw.battleCount ?? "n/a"}, threeCrownWins=${raw.threeCrownWins ?? "n/a"}`,
  );
  if (raw.currentFavouriteCard) {
    lines.push(`- Favourite card: ${cardLabel(raw.currentFavouriteCard)}`);
  }
  if (raw.currentPathOfLegendSeasonResult) {
    const pol = raw.currentPathOfLegendSeasonResult;
    lines.push(
      `- Path of Legend (current season): league=${pol.leagueNumber ?? "n/a"}, trophies=${pol.trophies ?? "n/a"}, rank=${pol.rank ?? "n/a"}`,
    );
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
  lines.push(`- Current trophies: ${raw.trophies ?? "n/a"}`);
  lines.push(`- Best trophies: ${raw.bestTrophies ?? "n/a"}`);
  if (raw.leagueStatistics) {
    lines.push("- League statistics (raw object keys present):");
    lines.push("```json");
    lines.push(JSON.stringify(raw.leagueStatistics, null, 2));
    lines.push("```");
  } else {
    lines.push("- League statistics: not present on profile");
  }
  if (raw.bestPathOfLegendSeasonResult) {
    lines.push(
      `- Best Path of Legend season: ${JSON.stringify(raw.bestPathOfLegendSeasonResult)}`,
    );
  }
  if (raw.lastPathOfLegendSeasonResult) {
    lines.push(
      `- Last Path of Legend season: ${JSON.stringify(raw.lastPathOfLegendSeasonResult)}`,
    );
  }
  lines.push("");

  lines.push("# Recorded Battle History Summary");
  lines.push("");
  lines.push(
    `IMPORTANT: This project only knows about **${analytics.totalRecordedGames} locally stored battles** covering **${analytics.coverage.period}**. The official API returns only a short recent battle log (~25–40 battles). Older history exists only if this collector synced while those battles were still in the API window.`,
  );
  lines.push("");
  lines.push(`- Stored battles: ${analytics.totalRecordedGames}`);
  lines.push(`- Wins / losses / draws / unknown: ${analytics.wins} / ${analytics.losses} / ${analytics.draws} / ${analytics.unknownOutcomes}`);
  lines.push(`- Win rate among decided games: ${pct(analytics.winRate)}`);
  lines.push(`- Earliest stored battle: ${analytics.coverage.earliestBattleTime ?? "n/a"}`);
  lines.push(`- Latest stored battle: ${analytics.coverage.latestBattleTime ?? "n/a"}`);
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
  lines.push("");
  if (analytics.trophyProgression.length) {
    lines.push("Trophy/rating observations from battles that include startingTrophies:");
    for (const point of topN([...analytics.trophyProgression].reverse(), 15)) {
      lines.push(
        `- ${point.battleTime} · ${point.gameMode} · start ${point.startingTrophies}` +
          (point.trophyChange == null
            ? ""
            : ` · Δ ${point.trophyChange >= 0 ? "+" : ""}${point.trophyChange}` +
              (point.endingTrophies == null ? "" : ` · end ${point.endingTrophies}`)),
      );
    }
  } else {
    lines.push("_No trophyChange/startingTrophies fields found in stored battles._");
  }
  lines.push("");

  lines.push("# Deck Performance");
  lines.push("");
  if (analytics.byDeck.length === 0) {
    lines.push("_No decks found in stored battles._");
  } else {
    for (const deck of topN(analytics.byDeck, 15)) {
      lines.push(
        `- ${deck.cards.join(", ")} — ${deck.games} games · W/L/D ${deck.wins}/${deck.losses}/${deck.draws} · WR ${pct(deck.winRate)} · first ${deck.firstSeen} · last ${deck.lastSeen}`,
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
  lines.push("Performance against recurring opponent decks (exact 8-card sorted match):");
  if (analytics.againstOpponentDecks.length === 0) {
    lines.push("_No opponent decks recorded._");
  } else {
    for (const row of topN(analytics.againstOpponentDecks, 15)) {
      lines.push(
        `- ${row.cards.join(", ")} — ${row.games} games · W/L/D ${row.wins}/${row.losses}/${row.draws} · WR ${pct(row.winRate)}`,
      );
    }
  }
  lines.push("");
  lines.push("Performance against individual opponent cards (card present in opponent deck):");
  for (const row of topN(analytics.againstOpponentCards, 20)) {
    lines.push(
      `- ${row.card}: ${row.games} games · W/L/D ${row.wins}/${row.losses}/${row.draws} · WR ${pct(row.winRate)}`,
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
    lines.push(`- Leaderboard source used: \`${meta.leaderboardSource}\``);
    lines.push(`- Leaderboard entries stored: ${meta.leaderboard.items.length}`);
    lines.push(`- Sample size requested: ${meta.derived.sampleSizeRequested}`);
    lines.push(`- Profiles fetched: ${meta.derived.sampleSizeFetched}`);
    lines.push(`- Failed samples: ${meta.failedSamples.length}`);
    lines.push(`- Meta updated at: ${meta.updatedAt}`);
    lines.push("");
    lines.push("Most common cards among sampled top players:");
    for (const row of topN(meta.derived.commonlyUsedCards, 25)) {
      lines.push(`- ${row.name}: ${row.count}/${meta.derived.sampleSizeFetched} (${pct(row.usageRate)})`);
    }
    lines.push("");
    lines.push("Most common exact decks among sampled top players:");
    for (const row of topN(meta.derived.commonlyUsedDecks, 15)) {
      lines.push(
        `- ${row.cards.join(", ")} — ${row.count} players (${pct(row.usageRate)})` +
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

  lines.push("# Data Coverage");
  lines.push("");
  lines.push(`- Player profile last updated: ${player.updatedAt}`);
  lines.push(`- Battle store last updated: ${battles.updatedAt}`);
  lines.push(`- Cards catalog last updated: ${cards?.updatedAt ?? "not synced"}`);
  lines.push(`- Meta sample last updated: ${meta?.updatedAt ?? "not synced"}`);
  lines.push(`- Stored battle count: ${analytics.totalRecordedGames}`);
  lines.push(`- Stored battle period: ${analytics.coverage.period}`);
  lines.push(
    "- Official API limitation: `/players/{tag}/battlelog` returns only recent battles and is not a full history API. This collector appends new battles over time and never deletes old ones.",
  );
  lines.push(
    "- Meta statistics are computed only from the sampled top-ranked player profiles fetched in the last meta sync; they are not a complete global meta.",
  );
  lines.push(
    "- Outcome detection uses boatBattleWon, then trophyChange, then crowns comparison; otherwise outcome is unknown.",
  );
  lines.push("");

  lines.push("# Last Updated");
  lines.push("");
  lines.push(`- Context generated at: ${now}`);
  lines.push(`- Analytics JSON: \`${DATA_FILES.analytics}\``);
  lines.push(`- Raw player: \`${DATA_FILES.player}\``);
  lines.push(`- Raw/merged battles: \`${DATA_FILES.battles}\``);
  lines.push(`- Raw cards: \`${DATA_FILES.cards}\``);
  lines.push(`- Raw+derived meta: \`${DATA_FILES.meta}\``);
  lines.push("");

  const markdown = `${lines.join("\n")}\n`;
  await writeTextFile(DATA_FILES.coachContext, markdown);
  console.log(`Wrote coaching context → ${DATA_FILES.coachContext}`);
  console.log(`Wrote analytics JSON → ${DATA_FILES.analytics}`);

  return { analytics, markdownPath: DATA_FILES.coachContext };
}
