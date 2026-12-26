# Implementation report — start.ng City

Built from `Whimsical.md` (the brief). Workspace note: **no start.ng repository was
supplied**, so per your instruction the work started with an inspection pass against the
live product, and the City was built from there as a standalone experience layer in
`startng-city/`.

## 1. What was inspected

Live sources (all verified directly before any UI code):

| Source | What it gave |
| --- | --- |
| `https://start.ng/` | Homepage IA, 188-game A–Z, publishing copy, Hangout entry |
| `https://start.ng/docs` + `/docs.md` | Real publishing rules: repo layout (`index.html` at top or `dist/`/`build/`/`docs/`/`out/`), file-type and size limits, relative paths, reserved names (`api`, `auth`, `login`, `www`, `3rdmainland`), cover (`cover.png` 16:10 ≥640×400), game standards (back link, branding, Share-on-X), `startng.json` (≤5 categories) |
| `https://api.start.ng/games` | 189 games with exactly 14 fields: `name, url, repo_url, by, updated_at, cover_url, description, update_problem, checked_at, live_commit, updates_paused_until, leaderboard, plays, hidden` |
| `https://start.ng/categories` (+ each category page, all pages) | 33 categories with official counts + full membership |
| `https://start.ng/tournament` | Today’s 5 games, “Ends at 6:00 PM Nigeria time” |
| `https://start.ng/spotlight` | Daily challenge: “Reach 59 in Rooftop Rush” |
| `https://start.ng/games/<name>`, `/leaderboard`, `/by`, `/hangout`, `/about`, `/aeo.txt`, `/sitemap.xml` | Per-game categories, leaderboard shape, top creators, Hangout controls |
| API probes | `POST /games/check` and `/games/publish` respond (422 on missing `repo_url`); **no CORS header for browser origins** — verified with preflight and POST |

Not available to this page (therefore deferred, never faked): sign-in/session state,
scores, personal bests, session-completion events, creator locations, listing/review
state, last-checked commit, live tournament JSON, any leaderboard JSON.

## 2. City features implemented

1. **City Gate** — “Where are we going?”, four route buttons with `aria-pressed`, live
   freshness marker, identity note + sign-in link, “Browse all games”.
2. **Route chooser** — `quick` (official *5-minute fun* category), `compete` (today’s
   tournament → challenge → real leaderboards), `strange` (real `updated_at` + odd
   categories), `build` (redirects to Launchpad). Every destination carries a reason
   like “Because you asked for 2 minutes · in the 5-minute fun category”. Updates in
   place, no reload.
3. **District map** — 7 districts, inline SVG route board with keyboard-focusable
   markers (`aria-label` with real counts), plus a mandatory plain-list fallback with
   counts, blurbs, 3 featured destinations and filtered-list links. Workshop/Hangout
   are link-only (no games forced).
4. **Live Event Strip** — tournament ticket + daily challenge ticket from the snapshot,
   with a stated freshness label and “saved directory” fallback notice.
5. **Play Trail preview** — labelled honestly (start.ng reports no completion event to
   this page); deterministic chain Next stop → Detour → Event with per-step reasons,
   play/again/return/dismiss actions. Dismiss returns to ordinary browsing.
6. **City Passport** — side drawer, localStorage only: visits, districts, creator
   signatures, 5 explained stamps, an optional hideable play-style label with its
   derivation shown, empty state (“Your passport will collect places as you play.”).
7. **Creator Launchpad** — 6 real stages (Prepare → Check → Name → Approve → Open the
   doors → Keep building) quoting docs requirements, a real `POST /games/check` call
   with blocking/warning/passed sections, live subdomain preview + reserved-name rules,
   a real `POST /games/publish` that only ever surfaces `approve_url` for the human to
   open (never auto-approves), and the playable vs `in_review` vs listed distinction.
8. **Game Routes** — 5 editorial routes (Lagos Rush Hour, The 5-Minute Break, Builder’s
   First Week, No Instructions Needed, Night Market), explicitly labelled as picks by
   this prototype; no invented times or participation counts.
9. **Hangout portal** + **Full Directory** (search, 33 real categories, most-played /
   A–Z sort, show-more, empty state) + dark theme, reduced-motion, focus-visible,
   mobile-first layout.

## 3. Deferred / unavailable

- Sign-in state, characters, scores, personal bests → passport stays local and empty
  until this browser actually opens games.
- Session-completion events → Play Trail is a *preview* and says so.
- Live tournament/challenge/leaderboard JSON → there is no public endpoint; values come
  from the fetched snapshot and are labelled with their fetch time.
- Browser-side check/publish → `api.start.ng` sends no `Access-Control-Allow-Origin`, so
  the Launchpad shows a precise “browser blocked the request” state with the exact curl
  command instead of a mocked result.
- Repository/branch/commit/size fields only render if a real API reply provides them.

## 4. Files changed

All new, under `startng-city/`:

- `index.html`, `styles/city.css` — page shell (9 sections + passport drawer) and the
  “street map meets arcade cabinet” design system (tokens, dark theme, reduced motion).
- `src/types.ts`, `src/logic/data.ts`, `src/logic/recommend.ts`, `src/logic/passport.ts`
  — domain types, district/category derivation, deterministic recommendation, passport.
- `src/ui/{dom,gate,events,map,trail,directory,launchpad,passport}.ts`, `src/main.ts` —
  sections and wiring.
- `scripts/fetch-data.mjs` (snapshot builder), `scripts/build.mjs`, `scripts/serve.mjs`,
  `scripts/smoke.mjs` (headless Chrome checks).
- `data/snapshot.json` — 189 games, 33 categories, tournament, challenge, fetch time.
- `tests/{recommend,passport,data}.test.mjs` — 28 unit tests.
- `tsconfig.json`, `tsconfig.build.json`, `package.json`, `IMPLEMENTATION.md`.

## 5. Commands run

| Command | Result |
| --- | --- |
| `node scripts/fetch-data.mjs` | ✅ 189 games, 33 categories, tournament=5, challenge=available |
| `npm run typecheck` | ✅ tsc strict, no errors |
| `npm run build` | ✅ dist/ 347 KB (no bundler dependency) |
| `npm test` | ✅ 28/28 |
| `npm run smoke` (headless Chrome vs `dist/`) | ✅ 27/27 — gate, routes+`aria-pressed`, reasons, event strip, 7 markers ↔ list equivalence, trail honesty, passport empty→stamped→Escape, search/A–Z, 6 stages, all links on `*.start.ng`, 375 px no overflow, dark theme, no page errors |

## 6. Assumptions & remaining work

- Data honesty: the snapshot is fetched at build/refresh time; the page additionally
  *attempts* a live `api.start.ng/games` fetch and labels the result “Live games feed”
  vs “Saved directory · fetched …”. Tournament/challenge are always snapshot-sourced
  and labelled as such.
- District membership is derived only from official category membership; games with no
  matching category belong to no district (unit-tested).
- “New in the City” is labelled as **last-7-days activity**, because `updated_at` does
  not distinguish new games from updates.
- Not a git repository, so no branch/commits were created; nothing was pushed.
- To serve: `npm run build && npm run serve` (http://localhost:5173). Refresh data with
  `npm run fetch-data`.

## 7. Whimsy Edition (visual re-skin)

Only the look changed; all TypeScript, data logic, tests and honesty labels are untouched.

- `styles/city.css` — rewritten: cream polka-dot paper, wobbly sticker borders, hard offset
  shadows, danfo-yellow / jollof-pink / sky palette, Fredoka + Caveat fonts, tilted cards that
  straighten on hover, marching map routes, emoji on route buttons and section titles (CSS
  `::before`, so no text content or test selectors change). Dark theme and reduced-motion kept.
- `index.html` — fonts, 🚌 brand mark, floating snacks in the gate, a decorative danfo road
  between the gate and “Today in the City”, a footer sign-off, `whimsy.js` script tag.
- `public/whimsy.js` — optional decoration only: tap the bus to honk, tap a snack for a joke,
  cursor sparkles (skipped for touch and reduced motion).
