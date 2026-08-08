# RoyaleLens — Clash Royale collector + local analytics dashboard

Local TypeScript collector for the official Clash Royale API, plus a premium Next.js analytics dashboard that reads the synced JSON files.

This project:

1. Pulls data from the official Supercell Clash Royale API
2. Persists raw + derived JSON under `data/`
3. Generates `data/coach-context.md` for an external AI coaching project
4. Serves a local dashboard (`npm run dev`) that visualizes the same dataset

Official docs: [developer.clashroyale.com](https://developer.clashroyale.com/)  
Base API: `https://api.clashroyale.com/v1`

## Setup

1. Create an API key at [developer.clashroyale.com](https://developer.clashroyale.com/) (IP-restricted)
2. Copy env:

```bash
cp .env.example .env
```

```env
CR_API_TOKEN=your_token_here
CR_PLAYER_TAG="#YOURTAG"
CR_API_BASE_URL=https://api.clashroyale.com/v1
META_PLAYER_SAMPLE_SIZE=100
META_CONCURRENCY=5
META_LEADERBOARD_SOURCE=pathOfLegend
```

Requires Node.js 20+.

```bash
npm install
```

## Workflows

### Sync (on demand)

```bash
npm run sync
```

Or use **Run sync** in the dashboard sidebar / System page. That runs the same collector locally — there is still no cron, schedule, or background auto-sync.

Useful scripts:

| Script | What it does |
| --- | --- |
| `npm run sync` | Full collect: player, battles, cards, context extras, meta, analytics, coaching context |
| `npm run sync:player` | Refresh `data/player.json` |
| `npm run sync:battles` | Merge recent battle log into historical `data/battles.json` |
| `npm run sync:cards` | Refresh card catalog + image index |
| `npm run sync:context` | Chests, events, clan/river race, side leaderboards |
| `npm run sync:meta` | Lean Ranked/PoL top-player sample + derived meta |
| `npm run build:context` | Rebuild analytics + `coach-context.md` from local files (no API) |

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

## Generated files

| File | Contents |
| --- | --- |
| `player.json` | Raw profile + dashboard `summary` |
| `battles.json` | Historical battles with `raw` + `normalized` views |
| `cards.json` | Catalog + `index` for image/name lookups |
| `context.json` | Chests, events, clan, side leaderboards |
| `meta.json` | Lean top-player sample + derived usage stats |
| `analytics.json` | Personal analytics for the dashboard |
| `coach-context.md` | Factual AI coaching context |
| `API_LIMITATIONS.md` | Documented official API constraints |

## Design notes

- Card levels are ignored in analytics and never shown in the UI
- Meta sampling prefers Ranked / Path of Legend leaderboards
- Meta samples store decks only (not full card collections) to stay lean
- Archetypes are heuristic inferences, not official labels
- Absolute Ranked rating history is often unavailable from the battle log

See `data/API_LIMITATIONS.md` after sync for the current limitation list.
