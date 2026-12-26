# AGENTS.md — start.ng City: The City That Plays Back

## Mission

Build a high-quality, whimsical redesign of **start.ng**, a Nigerian browser-game platform. The redesign must make start.ng feel like one playable place rather than a beautiful directory of unrelated game links.

The product idea is:

> **Start.ng City — The City That Plays Back**You do not browse a pile of games. You go somewhere.

Players enter through a city gate, choose a route, visit real game destinations, receive an honest next-stop recommendation, collect a lightweight City Passport, and can become creators through a visible Launchpad workflow.

This is an implementation brief. Follow it as the source of truth for the new experience, but verify every platform behavior against the actual repository and live start.ng before changing code.

## Important: this is not a fork of the reference redesign

A community redesign exists at:

```
https://github.com/AMercy-lab/START.NG-REDESIGN
```

Use it only as a visual benchmark to understand the quality bar. **Do not clone it, copy its source code, copy its component structure, copy its CSS, copy its exact animation choreography, or build on top of it.** Start from the actual start.ng repository supplied for this task.

The reference redesign already does these things well:

- Floating game covers around a hero.

- Typing/revealing game addresses.

- A scroll-pinned tournament sequence.

- Animated category art.

- Tactile game cards with lean and hover effects.

- Daily challenge and creator sections.

- A publishing guide.

- Dark mode, keyboard support, and reduced-motion handling.

Do not try to beat it by adding more floating cards, more hover effects, or a longer marketing page. Beat it by implementing a stronger product loop:

1. Route-based discovery.

1. A useful next-game Play Trail.

1. A transparent player City Passport.

1. A creator Launchpad tied to the real publishing flow.

1. Community Game Routes that connect existing games.

## Live product references

Before editing, inspect the live product and official documentation:

```
https://start.ng
https://start.ng/docs
https://start.ng/hangout
```

Also inspect the actual repository supplied to you. Never assume the framework, API shape, route names, authentication model, or deployment setup from a concept document or from another repository.

## Product context to preserve

The redesign is an experience layer over the existing start.ng platform. Preserve the real platform behavior wherever it already exists:

- Existing game links and canonical game addresses.

- Existing player identity behavior.

- Existing tournament and daily-challenge behavior.

- Existing GitHub-to-live publishing workflow.

- Creator subdomains and publication states.

- Existing Hangout entry point.

- Existing sign-in and account behavior.

- Existing API contracts unless the repository explicitly requires a compatible change.

Do not turn the prototype into a fake metaverse. The city is an interface metaphor: a map, districts, routes, signs, tickets, posters, and portals built from real platform data.

## Required first step: inspect before editing

Do not write UI code until you have completed an inspection pass. Record findings in your working notes or pull request description.

Inspect all of the following:

1. The repository README and package manifest.

1. The application entry point.

1. The route structure and route-level data loaders.

1. Existing API clients, server actions, proxy routes, and environment variables.

1. Game, creator, tournament, challenge, category, and Hangout data types.

1. Authentication and player-identity behavior.

1. Existing publishing/checking/approval flows.

1. Existing design tokens, CSS variables, theme files, typography, and icon system.

1. Existing layout, navigation, cards, buttons, badges, drawers, dialogs, tables, empty states, and toast components.

1. Existing responsive breakpoints and mobile navigation.

1. Existing tests, linting, type-checking, build commands, and visual-regression tooling.

1. Existing analytics or telemetry hooks. Do not add invasive tracking.

1. Existing image-loading and asset-hosting rules.

1. Whether a game detail route or end-of-game return path already exists.

1. Whether the API actually exposes scores, recent games, player history, active tournaments, creator metadata, or session completion events.

Run the repository’s existing setup and checks before making changes. At minimum, identify the correct equivalents of:

```bash
npm install
npm run dev
npm run build
npm run lint
npm run typecheck
npm test
```

Only run commands that exist in the repository. Do not modify package scripts merely to make an invented command pass.

## Implementation strategy

Implement progressively. Do not replace the entire application in one pass.

Use this order:

1. City Gate and route chooser.

1. Accessible district map and destination list.

1. Play Trail recommendation panel.

1. City Passport using only available data.

1. Creator Launchpad.

1. Game Routes and event integration.

1. Visual polish, responsive refinement, and performance work.

At every stage keep the existing application buildable and keep real links working.

## Required homepage structure

The redesigned homepage should use this information architecture unless repository constraints make a route impossible. If a section cannot be powered by real data, keep it as an honest explanation or omit it; do not fill it with invented facts.

1. **City Gate** — the first screen and main interaction.

1. **Live Event Strip** — current tournament and daily challenge.

1. **District Map** — route destinations using real game data.

1. **Play Trail Preview** — a short next-stop sequence.

1. **New in the City** — recently published or newly surfaced games.

1. **Builder Launchpad** — the real GitHub publishing journey.

1. **Hangout Portal** — optional entry to the social 3D space.

1. **Full Directory** — search, categories, filters, and A–Z fallback.

The page should be purposeful rather than an extremely long sequence of marketing sections.

# Feature requirements

## 1. City Gate

Build a prominent first-screen experience with the prompt:

```
Where are we going?
```

Provide four route choices:

- **I have 2 minutes.**

- **I want to compete.**

- **Show me something strange.**

- **I want to build.**

Also provide:

- Start.ng branding and ordinary navigation.

- A compact player identity area when the user is signed in.

- A visible current tournament or challenge marker when live data exists.

- A conventional **Browse all games** action for users who do not want guided discovery.

Route choices must update the destination set without requiring a full page reload when the app architecture permits it.

Each destination must explain why it appeared. Use transparent labels such as:

```
Because you asked for 2 minutes · keyboard game · new this week
```

Do not claim to infer a user’s mood or personality. Route choices are explicit user preferences, not hidden profiling.

### Route behavior

**I have 2 minutes** should prefer games that the data explicitly identifies as quick, simple, or small. If duration data is unavailable, use a clearly named fallback such as “shortlist from quick-start tags,” or do not claim a duration.

**I want to compete** should prioritise games connected to an active tournament, leaderboard, or challenge only when the API confirms that relationship.

**Show me something strange** should surface newly published, less-played, experimental, or unusual games only when the underlying data supports those labels. Do not imply that a game is unpopular as a negative judgment.

**I want to build** should focus the user on the Launchpad and publishing requirements.

## 2. City map and districts

Create a compact illustrated map or route board. It must be a navigation/filter surface, not a mandatory game world.

Use these conceptual districts:

- **The Junction** — quick and familiar games.

- **The Night Market** — games connected to streets, food, music, and local stories when tagged accordingly.

- **The Arena** — tournaments, score chasing, and competitive games.

- **The Oddments** — unusual experiments and new releases.

- **The Story Row** — narrative, puzzle, and slower games.

- **The Workshop** — creator publishing and game-building guidance.

- **The Hangout** — the existing shared social space.

Districts are presentation groups. Do not force a game into a district if the data does not support the classification.

Each district marker should provide:

- A real count when available.

- A short description.

- A few featured destinations.

- A link to the full filtered list.

- A keyboard and screen-reader accessible equivalent.

The same content must also be available as ordinary headings, lists, search results, filters, and links. The map must never be the only navigation mechanism.

## 3. Play Trail

Implement a Play Trail wherever the repository has a real game detail, game return, score submission, or post-play route. If the repository does not expose a session-completion event, implement the first version on the game-detail route and label the state honestly; do not pretend that a game was completed.

A Play Trail should show a short chain such as:

```
You played Lagos Bike Rush
        ↓
Next stop: Danfo Make Way
        ↓
Detour: a 90-second game by a new creator
        ↓
Event: today’s tournament game
```

Recommendations may use:

- Shared categories or tags.

- Shared control type.

- Similar declared session length.

- The current tournament or challenge.

- The same creator’s other games.

- One intentional “opposite choice” for discovery.

Use deterministic, explainable ranking. Do not add an opaque recommendation service for the prototype.

The player must be able to dismiss the recommendation and return to ordinary browsing.

### Play Trail panel contents

Show only the values available from real data:

- Result or personal best, if available.

- **Play again** action.

- One recommended next destination.

- A plain-language reason for the recommendation.

- Creator link.

- Shareable result or game link.

- Return to city map.

If score or completion data is unavailable, omit that block or display a precise “Score unavailable” state. Never render fake scores such as `9,842` merely to make the design look complete.

## 4. City Passport

Create a lightweight player identity view, preferably as a drawer, panel, or profile route rather than a forced full-screen modal.

Use only data start.ng actually exposes. Possible fields include:

- Character identity.

- Recently visited games.

- Personal bests.

- Tournament entries or tickets.

- Daily challenge stamps.

- Creator signatures from games played.

- Districts visited.

- An optional transparent play-style label based on observable activity.

Do not invent psychological claims. If a play-style label is implemented, explain how it is derived and allow the user to hide it.

Possible stamps:

- First game played.

- First game by a new creator.

- First tournament entered.

- Three districts visited.

- First game published.

- A game from another African country, only when creator location is explicitly available.

Stamps are memory cues, not competitive advantages, paid unlocks, or a ranking system.

When the API does not provide passport history, build the visual component with an explicit empty state such as:

```
Your passport will collect places as you play.
```

Do not seed a real user’s passport with fabricated activity.

## 5. Creator Launchpad

Reframe the publishing experience as a visible staged workflow. Preserve the actual start.ng publishing flow and human approval gate.

The Launchpad stages are:

### Stage 1 — Prepare

Show the actual repository requirements after verifying them against `https://start.ng/docs` and the supplied codebase:

- Public GitHub repository.

- Committed `index.html` in the accepted location.

- Relative asset paths.

- Supported file types.

- Cover image requirements, such as `cover.png`, only if confirmed.

- No secrets in the repository.

- Optional `startng.json` metadata only if confirmed.

Do not silently invent requirements.

### Stage 2 — Check

Use the existing game-check endpoint or service. Present a human-readable report with separate sections for:

- Blocking errors.

- Warnings.

- Passed checks.

- Recommended improvements.

Every message must explain whether it blocks publishing.

### Stage 3 — Name

Preview the final creator subdomain, for example:

```
my-game.start.ng
```

Explain naming constraints and reserved names using the real platform rules. Do not promise that a name is available until the platform confirms it.

### Stage 4 — Approve

Show the owner exactly what they are approving. Preserve the human approval gate. Never auto-approve publication as a convenience.

### Stage 5 — Open the doors

After a successful publish, show only confirmed values:

- Live game URL.

- Cover preview.

- Repository and branch.

- Files and size, if exposed.

- Live commit, if exposed.

- Listing/review state.

- Share link/card.

- Visit-your-game action.

Distinguish clearly between:

- Playable at a creator subdomain.

- Submitted for listing review.

- Listed in the public directory.

Do not call a game listed until the platform says it is listed.

### Stage 6 — Keep building

Explain the real update loop:

```
Push to GitHub → start.ng checks the branch → the live game updates
```

Show last checked commit and next check state only when the API exposes them.

## 6. Game Routes

Add Game Routes only if the repository has a suitable content/data model or if the implementation clearly identifies them as editorial content.

A Game Route is a curated sequence of three to five existing games with:

- Route title.

- Short description.

- Estimated total time only when it is sourced or explicitly editorial.

- Ordered game destinations.

- Share link.

- Individual canonical game links.

Example route themes:

- Lagos Rush Hour.

- The 5-Minute Break.

- Builder’s First Week.

- No Instructions Needed.

- Night Market.

Do not fabricate participation counts, creator locations, review states, or popularity metrics.

## 7. Hangout portal

Keep the Hangout optional. Provide a visually appealing portal or entry card with the real link and a short explanation.

Possible visual portals:

- Tournament board.

- New-game poster wall.

- Route kiosk.

- Creator launch board.

- Current challenge portal.

Do not make a 3D canvas mandatory for homepage discovery. Keep the map/list interface fast and accessible.

# Visual design direction

Use a visual language described as:

> **Street map meets arcade cabinet.**

The design should feel Nigerian, welcoming, playful, and contemporary without using stereotypes or reducing Nigeria to decorative motifs.

Use:

- Warm map-paper base colours.

- Bright route lines as navigation cues.

- Chunky illustrated district markers.

- Storefront-sign or transit-ticket game cards.

- Small character cut-outs at junctions.

- Strong solid colour blocks.

- Posters, stickers, stamps, signs, and route labels.

- Clear typography with excellent small-screen legibility.

Avoid:

- Copying the reference redesign’s exact ink-and-lime editorial system.

- Floating game covers as the main hero composition.

- A scroll-pinned tournament scene as the primary narrative device.

- Cards that all lean or tilt toward the cursor.

- Generic neon cyberpunk city aesthetics.

- A dashboard full of fake statistics.

- A 3D experience that delays the first game.

The city must look like a place built for games, not a portfolio landing page.

## Motion requirements

Use motion for orientation and state changes:

- A route line draws from the selected route to a destination.

- A district marker opens into its list.

- A tournament ticket flips to reveal its confirmed state.

- A passport stamp lands after a real milestone.

- A game card joins the Play Trail after a real event.

Do not animate every element. The first playable action must be fast.

Use CSS transforms and the repository’s existing animation tooling where possible. Avoid adding a heavy animation dependency if the repository already has an adequate solution.

Implement:

- `prefers-reduced-motion` behavior.

- No essential information that appears only through animation.

- A stable final state for every animated interaction.

- Keyboard-accessible equivalents for map interactions.

- Focus-visible states that remain visible over the map artwork.

## Responsive requirements

Design mobile first, then enhance for larger screens.

On small screens:

- The City Gate route choices become a clear vertical or two-column grid.

- The map can become a stacked route board or horizontally scrollable region with visible controls.

- Never require pinch-zoom to understand a district.

- Keep the ordinary game list immediately accessible.

- Make the Launchpad stages readable without side-by-side columns.

- Keep buttons at comfortable touch sizes.

- Prevent decorative artwork from pushing the first game action below an unreasonable scroll depth.

On large screens:

- Use the map as a visual orientation layer.

- Keep content width controlled.

- Do not spread cards so far apart that relationships become unclear.

- Keep the Play Trail and event strip in the main reading flow.

## Accessibility requirements

Meet the strongest accessibility level practical for the repository.

Required:

- Semantic headings in order.

- Native links and buttons for actions.

- Full keyboard operation.

- Visible focus indicators.

- `aria-pressed` or equivalent state for route filters.

- Accessible names for district markers.

- A non-map list fallback.

- Screen-reader text explaining route reasons.

- No colour-only meaning.

- Sufficient contrast for map labels, route lines, and buttons.

- Alt text for meaningful artwork; empty alt text for decorative artwork.

- Reduced-motion mode.

- Error, loading, empty, and stale-data states.

- No modal that traps the user without an accessible close path.

Test with keyboard-only navigation and a screen reader if available.

## Data honesty and privacy

These rules are non-negotiable:

- Do not invent scores.

- Do not invent player counts.

- Do not invent current tournaments.

- Do not invent creator locations.

- Do not invent review or listing states.

- Do not invent commit hashes or deployment times.

- Do not expose emails or private account data.

- Do not change how games receive player identity.

- Do not add hidden behavioral profiling.

- Do not send new personal data to third-party services.

- Clearly label cached, saved, preview, editorial, and live data.

If live data fails, show a useful fallback with a label such as:

```
Some city signs are offline. Showing the latest saved directory.
```

Do not make a failed API request look like an empty platform.

## Error and loading states

Design these intentionally before polishing the success state:

1. First load.

1. Live event loading.

1. Live event unavailable.

1. Game list unavailable.

1. No results for a route.

1. No passport history.

1. Publishing check in progress.

1. Publishing check with blocking errors.

1. Publishing check with warnings only.

1. Approval waiting.

1. Game playable but not yet listed.

1. Hangout unavailable.

Empty states should be friendly but precise. Do not hide technical or workflow status behind whimsical copy.

## Suggested component boundaries

Adapt these names to the repository’s conventions; do not force this exact structure:

```
CityGate
RouteChooser
RouteReason
CityMap
DistrictMarker
DistrictListFallback
LiveEventStrip
TournamentTicket
DailyChallengeCard
GameDestinationCard
PlayTrail
PlayTrailStep
CityPassport
PassportStamp
Launchpad
LaunchpadStage
LaunchCheckReport
GameRouteCard
HangoutPortal
DirectoryFilters
GameDirectory
OfflineDataNotice
```

Keep data fetching and business rules separate from decorative components. A route selector should not know how to draw a map. A game card should not contain publishing logic.

## Recommendation logic for the first version

Do not build machine learning for this task. Create a deterministic selector with tests.

A reasonable first implementation:

1. Start with all games available from the repository’s existing data source.

1. Apply explicit route filters where data supports them.

1. Remove the currently viewed game from the next-stop list.

1. Prefer the same category/tag, then the same creator, then a discovery candidate.

1. Break ties deterministically so the UI does not jump on every render.

1. Return the reason alongside the game.

1. If no supported reason exists, show a generic but honest reason such as “A nearby stop from the directory.”

Represent the result as a typed object similar to:

```
type Recommendation = {
  game: Game;
  reason: string;
  basis: 'tag' | 'creator' | 'event' | 'new' | 'discovery' | 'fallback';
};
```

Use the repository’s existing game type if one exists. Do not duplicate conflicting domain types.

## Asset and illustration guidance

Prefer lightweight, maintainable assets:

- Inline SVG for district markers and route lines.

- CSS for simple ticket, sign, and stamp shapes.

- Existing start.ng game covers where permitted.

- Local optimized image assets for original illustrations.

- Lazy-loading for non-critical imagery.

Do not download or copy artwork from the reference redesign. Do not use copyrighted images without a clear source and license. If an original visual asset is needed, create a simple local illustration consistent with the street-map/arcade direction.

## Performance requirements

The first screen should remain fast on mobile networks.

- Avoid a mandatory 3D canvas.

- Lazy-load below-the-fold images.

- Do not ship a large illustration library for a few icons.

- Avoid continuous animation loops when the tab is hidden.

- Keep route selection responsive.

- Use stable image dimensions to prevent layout shift.

- Do not block the first game link on non-critical API calls.

- Preserve caching behavior unless there is a clear correctness issue.

Measure the built output using the repository’s available tooling. At minimum, inspect bundle size and run a production build.

## Testing checklist

Add or update tests for all behavior that can be tested without a browser:

- Route selection returns the expected filter state.

- Recommendation ranking is deterministic.

- Current game is excluded from its own next-stop result.

- Recommendation reason matches its basis.

- No-result routes show a correct fallback.

- Live and cached data states are distinguished.

- Passport omits unavailable fields.

- Publishing stages show the correct state.

- Listing and playable states are not conflated.

- Keyboard state changes work.

Manually verify:

- City Gate on mobile and desktop.

- Route selection and reset.

- Map marker and list fallback equivalence.

- Game links point to real destinations.

- Tournament/challenge links point to real destinations.

- Play Trail links are canonical and open the correct game.

- Passport with signed-out, empty, and populated states.

- Launchpad with loading, error, warning, approval, and success states.

- Hangout portal.

- Offline or failed API behavior.

- Dark theme if the repository supports it.

- Reduced-motion mode.

- Keyboard-only navigation.

- Focus visibility over the illustrated map.

Use the repository’s existing lint, typecheck, test, and build commands before declaring completion.

## Definition of done

The implementation is complete only when all of the following are true:

- The actual start.ng repository has been inspected before editing.

- The new work is independent of `AMercy-lab/START.NG-REDESIGN` source code.

- The first screen clearly presents the City Gate and four route choices.

- Route choices produce explainable destination changes.

- The city map has an accessible ordinary-list fallback.

- Real game links, tournament links, publishing links, and Hangout links continue to work.

- A Play Trail exists in the strongest route supported by the actual repository, without fabricated completion data.

- A City Passport exists using only real or clearly empty data states.

- The creator publishing flow is presented as a Launchpad without changing its real approval semantics.

- Game Routes are either implemented from real/editorial data or intentionally deferred.

- Loading, empty, stale, and error states are designed.

- Mobile layout is usable without zooming.

- Keyboard and reduced-motion behavior work.

- No private user data is exposed.

- No fake metrics or fictional platform states appear in the UI.

- Existing tests pass, new tests cover recommendation logic, and the production build succeeds.

## Delivery notes

If the repository is a Git repository, create a focused branch such as:

```
feat/startng-city-that-plays-back
```

Keep commits small and descriptive. Do not push or open a pull request unless the user explicitly authorizes it.

In the final implementation report, include:

1. What was inspected.

1. Which City features were implemented.

1. Which platform capabilities were unavailable and therefore deferred.

1. Which files changed.

1. Which commands were run and whether they passed.

1. Any assumptions or remaining integration work.

Do not claim that an API integration is complete if it is only mocked. Mark prototype-only content clearly in the code and UI.