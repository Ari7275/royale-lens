# RoyaleLens — Clash Royale collector + local analytics dashboard

Local TypeScript collector for the official Clash Royale API, plus a Next.js analytics dashboard.

**PostgreSQL is the source of truth.** The collector syncs Supercell API data into Postgres; the dashboard and analytics read from Postgres. `data/coach-context.md` remains a generated filesystem artifact for uploading to an external AI coaching project.

Official docs: [developer.clashroyale.com](https://developer.clashroyale.com/)  
Base API: `https://api.clashroyale.com/v1`

## Setup

1. Create an API key at [developer.clashroyale.com](https://developer.clashroyale.com/) (IP-restricted)
2. Ensure PostgreSQL is running locally and create a database:

```bash
createdb royale_lens
```

3. Copy env:

```bash
cp .env.example .env
```

```env
CR_API_TOKEN=your_token_here
CR_PLAYER_TAG="#YOURTAG"
CR_API_BASE_URL=https://api.clashroyale.com/v1
DATABASE_URL=postgresql://localhost:5432/royale_lens
META_PLAYER_SAMPLE_SIZE=100
META_CONCURRENCY=5
META_LEADERBOARD_SOURCE=pathOfLegend
```

Requires Node.js 20+ and PostgreSQL.

```bash
npm install
npm run db:migrate
```

### Migrating existing JSON data

If you already have files under `data/` from the previous JSON-backed version:

```bash
npm run db:migrate        # schema
npm run db:migrate-data   # idempotent import of data/*.json → Postgres
npm run build:context     # regenerate coach-context.md from Postgres
```

`db:migrate-data` preserves historical battles (insert-by-id, skip existing), card catalog, player profile, context, and lean meta samples.

## Workflows

### Sync (on demand)

```bash
npm run sync
```

Or use **Run sync** in the dashboard sidebar / System page. That runs the same collector locally — there is still no cron, schedule, or background auto-sync.

Useful scripts:

| Script | What it does |
| --- | --- |
| `npm run sync` | Full collect: player, battles, cards, context, meta, analytics, coaching context |
| `npm run sync:player` | Upsert primary player profile + snapshot |
| `npm run sync:battles` | Merge recent battle log into historical `battles` (dedupe by stable id) |
| `npm run sync:cards` | Refresh card catalog |
| `npm run sync:context` | Chests, events, clan/river race, side leaderboards |
| `npm run sync:meta` | Lean Ranked/PoL top-player sample + derived meta |
| `npm run build:context` | Rebuild analytics snapshot + `coach-context.md` from Postgres (no API) |
| `npm run db:generate` | Generate Drizzle migrations from schema |
| `npm run db:migrate` | Apply SQL migrations |
| `npm run db:migrate-data` | One-time/idempotent import of legacy `data/*.json` |
| `npm run db:studio` | Open Drizzle Studio |

### Dashboard

```bash
npm run sync   # when you want fresh data
npm run dev    # http://localhost:3000
```

Routes:

- `/` Overview
- `/battles` Searchable battle history
- `/decks` Deck performance
- `/matchups` Opponent cards / decks / archetypes
- `/progress` Trends over stored history
- `/meta` Local top-player sample
- `/system` Sync diagnostics

## Data model (Postgres)

| Table | Role |
| --- | --- |
| `players` | Primary tracked player (`CR_PLAYER_TAG`); schema allows more players later |
| `player_snapshots` | Historical profile snapshots on each player sync |
| `battles` | Accumulating battle history + normalized query columns + raw/normalized JSONB |
| `battle_cards` | Normalized per-card rows (no levels) for appearance / combo queries |
| `cards` | Official card catalog |
| `context_snapshots` | Chests / events / clan / side leaderboards |
| `leaderboard_snapshots` | Historical leaderboard rank rows |
| `meta_players` | Deduplicated meta player identities |
| `meta_observations` | Lean per-sync deck/ranked samples (not full profiles) |
| `analytics_snapshots` | Materialized personal analytics payloads |
| `sync_runs` | Sync/import run telemetry for the System page |

## Generated artifacts

| Artifact | Status |
| --- | --- |
| PostgreSQL tables | **Source of truth** |
| `data/coach-context.md` | Generated from Postgres for external AI upload |
| `data/API_LIMITATIONS.md` | Generated documentation |
| `data/*.json` | **Not required** after migration; optional leftover/debug only |

## Design notes

- Card levels are ignored in analytics and never shown in the UI
- Battle history accumulates; older battles are never deleted when the API window moves on
- Battle ids are deterministic hashes for stable deduplication across syncs
- Meta sampling prefers Ranked / Path of Legend leaderboards
- Meta stores lean deck observations only (not full card collections)
- Archetypes are heuristic inferences, not official labels
- Absolute Ranked rating history is often unavailable from the battle log

See `data/API_LIMITATIONS.md` after sync for the current limitation list.
