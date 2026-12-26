## Ticket

<!-- Link the approved ClickUp/Linear ticket. -->

- **Ticket ID:** neo-1068 — issue [#1068](https://github.com/zeduchat/zedu-fe/issues/1068)
- **Ticket title:** Fix the invoice route returning the same sample invoice for every ID

Closes https://github.com/zeduchat/zedu-fe/issues/1068

## Team lead

@TrippleA001

## What changed

<!-- Short summary of the change. -->

The billing invoice route read the dynamic `id` and then rendered one fixed, hard-coded `invoiceData` sample object (Berlin office address, `Mark Essien`, `Emerj LLC`, invoice `1091`, date `1 June 2025`) for **every** URL, including unknown ones like `/billing/invoice/zzz`. The page was also indexable by crawlers.

Five files, one logical change:

| File                                                                 | Change                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/(client)/billing/invoice/[id]/page.tsx`                     | Now a server component: validates the route id with `isValidInvoiceId`, calls `notFound()` for a malformed id before anything reaches the data layer, and exports `robots: { index: false, follow: false }`. The sample object is removed (26 insertions, 255 deletions). Existing route layout untouched.          |
| `src/app/(client)/billing/invoice/[id]/_components/invoice-view.tsx` | New. The existing invoice UI moved here unchanged (342 lines, identical markup); only the data source changed. Loads the authorized list, resolves the invoice with `selectInvoice`, and calls `notFound()` when the invoice is unknown, belongs to another organisation, or the session/lookup is missing.         |
| `src/app/(client)/billing/invoice/[id]/not-found.tsx`                | New, one line: `export { default } from "~/app/not-found";`. `notFound()` throws, and the `ErrorBoundary` in `(client)/layout.tsx` would swallow it; a segment's not-found boundary sits below its parent layouts, so it catches the signal first and renders the 404 page instead of the "unexpected error" state. |
| `src/lib/invoice.ts`                                                 | New. `isValidInvoiceId` (length + URL-safe charset) and `selectInvoice`, which normalizes untrusted rows, refuses a row declaring a different organisation, and returns `null` for unknown/foreign/malformed ids. `null` means not-found and is never a reason to fall back to sample data.                         |
| `src/lib/invoice.test.mjs`                                           | New. 8 regression tests.                                                                                                                                                                                                                                                                                            |

There is no single-invoice endpoint in the approved API contract, so the invoice is resolved by matching the requested id against the org-scoped payment-history list the authenticated user may already read (`GET /subscriptions/list/{orgId}`), called with the app's existing client session via `GetRequest`. No new endpoint, table, schema or auth mechanism was invented.

## Why

<!-- The problem or reason this ticket exists. -->

Issue [#1068](https://github.com/zeduchat/zedu-fe/issues/1068): the route ignored its own dynamic parameter, so the same sample invoice was served for every id — unknown ids returned 200 with fake billing data instead of a 404, one org's invoice could be presented to anyone who guessed the URL shape, and private billing pages were crawlable. Invoice pages must be resource-specific, authorization-safe, 404-correct and noindexed.

The backend does not expose an authorized single-invoice lookup (no such helper exists in `src/utils`, and there is no server action or repository layer for invoices). Rather than invent an endpoint or keep rendering the placeholder, the route now resolves the invoice from the existing authorized list — this is the backend follow-up to confirm with the issue owner.

## How to test

<!-- Numbered steps a reviewer can follow to verify the change themselves. -->

1. Run `pnpm check-format`, `pnpm check-lint`, `pnpm check-types`, `pnpm build` and `node --test src/lib/invoice.test.mjs` from the repo root.
2. Run the app with `pnpm dev` and sign in with a test account that has an organisation.
3. Open `/<org>/settings/organisation/billing` and copy a real payment-history row id from the `GET /subscriptions/list/{orgId}` response.
4. Visit `/billing/invoice/<that-id>` and confirm the invoice renders with that plan name, amount and dates.
5. Visit `/billing/invoice/zzz` and a second unknown id such as `/billing/invoice/00000000-0000-0000-0000-000000000000`.
6. Visit `/billing/invoice/<an-id-from-a-different-organisation>` or the same ID in a private/incognito window with no session.
7. View source on a rendering invoice page and look for `<meta name="robots" content="noindex, nofollow">`.

## What to expect

<!-- The expected behaviour after following the steps above. -->

- Step 4: the invoice for **that** id renders — two different valid ids never render identical hard-coded data.
- Step 5: the app's not-found page is displayed. Malformed IDs such as `zzz` produce a server-side 404; well-formed unknown IDs resolve to the same not-found UI. The sample invoice (`Emerj`, `Mark Essien`, invoice `1091`, `1 June 2025`) is never shown.
- Step 6: the same not-found page is displayed — "does not exist" and "exists but is unauthorized" are indistinguishable, so no billing data is disclosed. The reviewer's check: open `/billing/invoice/00000000-0000-0000-0000-000000000000` signed out and confirm the 404 UI, not the generic unexpected-error state.
- Step 7: `noindex, nofollow` is present, so the page is neither indexed nor followed.
- Unauthenticated access (no `token`/`orgId` in `localStorage`) also resolves to the same not-found page.

## Backend

<!-- Leave this section empty: your preview runs against the live backend. Use a test account, not a real one.
     Only if this PR needs backend work that isn't on dev yet, add a line here starting with "Backend URL:"
     followed by that backend's host, for example https://api.<team>.groups.zedu.chat. The Backend dependency
     check then blocks merging until the backend lands on the live backend and you delete the line. -->

## Test evidence

<!-- The Build check reports the build result automatically. Say which backend you tested against,
     and whether tests were added or updated for what this ticket changed (and why not, if not). -->

- Tested against: the existing live backend contract only (`GET /subscriptions/list/{orgId}` and `GET /organisations/{orgId}`) — no backend change, no new endpoint. Gates run locally on the branch `feat/1068-invoice-route-sample-data`; CI (Build, TypeScript, ESLint, Prettier, security scan) is green on this PR.
- Tests: added for exactly what this ticket changed — `node --test src/lib/invoice.test.mjs` → `# tests 8 / # pass 8 / # fail 0`, exit code 0. Coverage: valid id returns the matching invoice; unknown id is not found and never falls back (unknown id, empty list, non-list input); malformed id rejected before any lookup (`zzz`, short, empty, spaces, `../etc/passwd`, query string, percent-encoded traversal, 200-char id, non-strings); an invoice belonging to another organization is not rendered (foreign org row refused even when present, absent id → `null`, empty org context authorizes nothing, owning org still resolves its own); malformed list entries ignored and ids normalized to strings; the old fixed sample values appear nowhere in the route and validation/`selectInvoice`/`notFound()` are actually wired up; the route exports `noindex`/`nofollow` from a non-client page; the segment ships its own `not-found.tsx` so the 404 page wins over the client `ErrorBoundary`. No unrelated code gained coverage.
- Manual verification: while signed out, opening `/billing/invoice/00000000-0000-0000-0000-000000000000` displays the route's not-found page rather than the generic unexpected-error state.

Gates, exact commands and results:

- `pnpm check-format` → `All matched files use Prettier code style!`, exit 0.
- `pnpm check-lint` → exit 0, `✖ 122 problems (0 errors, 122 warnings)` — all warnings pre-existing, none in the files changed here.
- `pnpm check-types` → exit 0, 0 errors (verified with a cleared `tsconfig.tsbuildinfo`, with and without build artifacts). No error in any file changed here.
- `pnpm build` → exit 0, route built as `ƒ /billing/invoice/[id]` (dynamic, server-rendered on demand).
- Not run: `curl -i https://zedu.chat/billing/invoice/zzz` → `HTTP/2 404`, which needs a deployed environment; the equivalent paths are covered by the malformed- and unknown-id tests, both ending in `notFound()`.

## Mandatory checks

_A consolidated team PR ticks **Atomic** per ticket and lists its tickets in the description. The Size check is switched off for now._

- [x] **Atomic:** one logical change, at most ~400 lines of meaningful code (lockfiles and generated files like `*.tsbuildinfo` don't count). Larger needs a `size-override` label from a reviewer.
  - Ticket: **neo-1068** — [#1068](https://github.com/zeduchat/zedu-fe/issues/1068). 681 insertions / 255 deletions across 5 files, but ~340 of those insertions are the existing invoice UI relocated unchanged into `_components/invoice-view.tsx` (342 lines) plus a 1-line `not-found.tsx`; the genuinely new code is `src/lib/invoice.ts` (102 lines), the tests (210 lines) and the lookup/validation wiring (~90 lines).
- [x] **Database / API contract:** schema changes follow Expand-Contract — no destructive drops or renames.
  - No schema, migration, endpoint or response-shape change; the fix uses the existing `GET /subscriptions/list/{orgId}` contract only.
- [x] **Preview:** I checked the change in the PR's preview (or ran it locally, if the PR has no preview).
  - Ran locally: `pnpm build` and the targeted tests pass. Reviewer steps are under **How to test**.
- [x] **Protected files:** I did not change `.github/`, `AGENTS.md`, `CONTRIBUTING.md` or tooling config without reviewer agreement and the `config-change-approved` label.
  - `.github/pull_request_template.md` and the rest of `.github/` are untouched; the only files changed are the five listed under **What changed**.

## Screenshots / recording

N/A, non-visual change — the invoice presentation and styling are untouched; only data selection, not-found handling and indexing changed.

## Checklist

- [x] Linked to an approved ticket
- [x] Only intended files changed
- [x] No secrets or debug code committed
- [x] Tests added/updated for what this ticket changed (not retroactive coverage of unrelated code)
- [x] Team lead approved this PR
- [x] Self-reviewed (`git status` / `git diff`)
