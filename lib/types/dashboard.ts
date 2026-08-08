/**
 * Dashboard domain types.
 * Canonical definitions live in the collector (`src/types/storage.ts`);
 * this module re-exports them so the Next.js app keeps a stable import path.
 */
import type { PersonalAnalytics } from "../../src/types/storage";

export type {
  BattlesFile,
  CardsFile,
  ContextFile,
  MetaDerived,
  MetaFile,
  NormalizedBattle,
  NormalizedBattleSide,
  NormalizedDeckCard,
  PerformanceTally,
  PersonalAnalytics,
  PlayerFile,
  PlayerSummary,
  SampledMetaPlayer,
  StoredBattle,
} from "../../src/types/storage";

export type { BattleOutcome } from "../../src/utils/outcome";
export type { CardPlayMode } from "../../src/utils/card-mode";

export type SampleSizeTier = "low" | "preliminary" | "meaningful";

/** Convenience alias used by deck list components. */
export type PersonalAnalyticsByDeck = PersonalAnalytics["byDeck"][number];
