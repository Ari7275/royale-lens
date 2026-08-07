# clash-coach-data

Small TypeScript Node.js collector for **Clash Royale** data.

This project is **not** a UI or coaching app. It only:

1. Pulls data from the official Supercell Clash Royale API
2. Persists raw + derived JSON under `data/`
3. Generates `data/coach-context.md` for an external AI coaching project

Official docs: [developer.clashroyale.com](https://developer.clashroyale.com/)  
Base API: `https://api.clashroyale.com/v1`

## 1. Create a Clash Royale developer API key

1. Go to [https://developer.clashroyale.com/](https://developer.clashroyale.com/)
2. Register / log in
3. Open **My Account**
4. Create a new key
5. Add the **public IP address** of the machine that will call the API  
   Keys are IP-restricted. Requests from other IPs return `403 accessDenied`.
6. Copy the generated token

Scopes needed for this collector: normal `royale` read access (player, battlelog, cards, rankings).

## 2. Configure `.env`

```bash
cp .env.example .env
```

Fill in:

```env
CR_API_TOKEN=your_token_here
CR_PLAYER_TAG="#YOURTAG"
CR_API_BASE_URL=https://api.clashroyale.com/v1
META_PLAYER_SAMPLE_SIZE=100
META_CONCURRENCY=5
```

Notes:

- Quote the player tag. Unquoted `#...` values are treated as comments by dotenv.
- Keep the `#` in the player tag (or omit it; the collector normalizes either form)
- `.env` is gitignored — never commit tokens
- `META_PLAYER_SAMPLE_SIZE` controls how many top leaderboard players get profile/deck fetches
- `META_CONCURRENCY` limits concurrent profile requests during meta sampling

## 3. Install and run

Requires Node.js 20+.

```bash
npm install
npm run sync
```

Useful scripts:

| Script | What it does |
| --- | --- |
| `npm run sync` | Full collect: player, battles, cards, meta, then rebuild coaching context |
| `npm run sync:player` | Refresh `data/player.json` only |
| `npm run sync:battles` | Fetch recent battle log and merge into historical `data/battles.json` |
| `npm run sync:meta` | Refresh leaderboard sample + derived meta stats |
| `npm run build:context` | Rebuild `data/analytics.json` + `data/coach-context.md` from local files (no API calls) |
| `npm run typecheck` | TypeScript check |

## 4. Generated files

All outputs live in `data/`:

| File | Contents |
| --- | --- |
| `player.json` | Full raw player profile from `GET /players/{playerTag}` plus sync metadata |
| `battles.json` | Historical battle database. Each sync merges new battles from `GET /players/{playerTag}/battlelog`. Old battles are never deleted. Duplicates are prevented with a deterministic battle id. |
| `cards.json` | Raw card catalog from `GET /cards` (`items` + `supportItems`) |
| `meta.json` | Raw global leaderboard, sampled top-player profiles/decks, and derived card/deck/archetype usage stats |
| `analytics.json` | Personal coaching metrics computed from stored battles |
| `coach-context.md` | Main LLM-facing Markdown summary (facts only, no coaching opinions) |

### Battle identity

Battles are keyed by a stable hash of:

- `battleTime`
- battle `type`
- `gameMode` id/name
- sorted participant tags

### Meta sampling

1. Fetch `GET /locations/global/rankings/players?limit=N`
2. If empty (can happen early in a season), fall back to `GET /locations/global/pathoflegend/players?limit=N`
3. Fetch profiles for up to `META_PLAYER_SAMPLE_SIZE` players with concurrency + retries
4. Derive:
   - commonly used cards
   - commonly used exact decks
   - archetype candidates when a clear win-condition card is present
   - card usage rates among the sample

No invented global stats beyond what the fetched sample supports.

## 5. Known API limitations

- **Battle logs are short-lived.** `/players/{tag}/battlelog` returns roughly the last 25–40 battles as a bare JSON array. There is no official full-history endpoint. This project therefore maintains its own append-only store.
- **IP-locked tokens.** Keys only work from the IPs registered in the developer portal.
- **Aggressive rate limiting.** Excessive requests can yield `429` or sometimes `403 accessDenied`. The client retries on `429`/`5xx`, honors `Retry-After`, and spaces requests.
- **Optional fields are often omitted**, not returned as `null` (e.g. `clan`, `leagueStatistics`).
- **No explicit winner field** on battles. Outcome is inferred from `boatBattleWon`, then `trophyChange`, then crowns.
- **Global trophy rankings can be empty** early in a season; Path of Legend rankings are usually populated.
- **Season trophy ranking endpoints** have historically been unreliable; this collector does not depend on them.
- **Archetype labels are heuristic**, based only on recognizable win-condition cards in decks. If inference is unclear, no archetype is claimed.
- **Card upgrade copy requirements** are not provided by the API.

## Project layout

```text
src/
  api/          HTTP client + endpoint helpers
  analytics/    Personal + meta derived stats
  context/      coach-context.md generator
  sync/         player / battles / cards / meta sync steps
  types/        Zod schemas + storage types
  utils/        filesystem, decks, battle ids, concurrency
  cli.ts        npm script entrypoint
  config.ts     env loading
data/           generated outputs (gitignored except .gitkeep)
```

Adding another endpoint later is usually:

1. Add a helper in `src/api/endpoints.ts`
2. Add a sync module under `src/sync/`
3. Wire it into `src/cli.ts`
4. Optionally surface summarized facts in `src/context/coach-context.ts`
