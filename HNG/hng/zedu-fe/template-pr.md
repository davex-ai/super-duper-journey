## Ticket

<!-- Mandatory. The ticket/issue this PR addresses, e.g. ZED-142 -->

Ticket: neo-56

## Summary

<!-- What does this PR do, and why? Keep it short and specific. -->

The Stripe webhook (`POST /api/v1/subscriptions/webhook`) never checks the `Stripe-Signature` header, so any request can pretend to be Stripe. For credit top-ups it also never asks Stripe whether the payment was made, so a fake request can add credits to an organisation without paying.

The fix is delivered in two commits so the bug can be shown in CI:

1. `test`: adds `TestStripeWebhook_ForgedRequestIsRejected`, which sends a made-up signature and expects the request to be rejected with no credits added. On the code before the fix this test **fails** (CI is red on purpose in this commit).
2. `fix`: verifies the signature with `webhook.ConstructEvent` (400 on a missing or invalid signature, 500 if `STRIPE_WEBHOOK_SECRET` is not configured), and for `credit_topup` fetches the session from Stripe, requires it to be paid, and reads `org_id` and `plan_id` from Stripe's copy. The existing webhook tests now send signed payloads, and new tests cover missing, invalid, wrong-secret, tampered and expired signatures, an unpaid session, a failed Stripe lookup, and ids taken from Stripe's session. `STRIPE_WEBHOOK_SECRET` is added to `app-sample.env`.

The second commit also corrects the transaction checks in the new tests, after review feedback. The test fixture creates one starting "Top-up" transaction, so the tests now compare the transaction count before and after the request instead of expecting zero.

**Status:** both commits are pushed. CI is green on the fix commit: "Build and test" passes and the `tests/test_admin` package reports `ok`.

## Type of change

<!-- choice -->

- [ ] `feat` — new feature
- [x] `fix` — bug fix
- [ ] `docs` — documentation only
- [ ] `refactor` — no behaviour change
- [ ] `test` — tests only
- [ ] `perf` — performance
- [ ] `ci` — CI/workflows
- [ ] `chore` — maintenance
- [ ] `style` — formatting only
- [ ] `build` — build system/dependencies
- [ ] `revert` — revert of a previous change
<!-- /choice -->

## Related issue

<!-- e.g. Closes #123 -->

Closes [#56](https://github.com/zeduchat/zedu-be/issues/56)

## How has this been tested?

<!-- Give the exact commands and paste evidence (logs, curl output, screenshots). -->

Run by CI on this PR (check "Build and test"), with `go test -v -p 1 ./tests/... -timeout 600s`. Not run locally.

- Commit 1 (test only): `TestStripeWebhook_ForgedRequestIsRejected` fails. A request with a made-up signature returns 200 (`Should not be: 200`), and the organisation's credit balance goes from 100 to 1100 (`expected: 100, actual: 1100`). The credit transaction count goes from 1 (the fixture's starting transaction) to 2. This was the only failing test in the run. Screenshots below.
- Commit 2 (fix): the same test passes, along with `TestStripeWebhook_RejectsUnverifiedRequests` (missing signature, made-up signature, wrong secret, body changed after signing, expired signature), `TestStripeWebhook_RejectsEverythingWhenSecretIsNotConfigured`, `TestCreditTopupWebhook_SessionNotPaid`, `TestCreditTopupWebhook_StripeLookupFails` and `TestCreditTopupWebhook_UsesStripeCopyOfTheSession`.All of these pass in CI (screenshots below).

<!-- choice -->

- [ ] Manual
- [x] Unit
- [x] Integration
<!-- /choice -->

**Environment**

- Go version: 1.24 (from `go.mod`, as run by CI)
- Database: PostgreSQL, started by the CI job
- OS: GitHub Actions runner

## Checklist

- [x] Branch name follows `<type>/<TICKET-ID>-<short-desc>`
- [x] PR title follows conventional commits (`type(scope): description`)
- [x] Database changes follow **expand -> contract**
- [x] Tests added or updated under `tests/test_<feature>/`
- [x] `go build ./...` passes locally
- [x] `go test ./tests/... -p 1 -timeout 600s` passes locally
- [x] No secrets, keys or `app.env` values are included

## Database / migrations

N/A. No database changes.

## Protected files

None changed. `internal/config/env.go` already defines `STRIPE_WEBHOOK_SECRET` and is not touched. `app-sample.env` gets one new placeholder line (`STRIPE_WEBHOOK_SECRET=whsec_******`).

## Screenshots / evidence

**Before (commit 1, test only):**

|                                               Build Status                                                |                                                Error Logs                                                 |
| :-------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------: |
| <img src="https://github.com/user-attachments/assets/4b566d0d-f484-481a-a436-49d62101fdd8" width="400" /> | <img src="https://github.com/user-attachments/assets/6efcc0ef-7149-4b8f-8133-f5f45f3def60" width="400" /> |

**After (Commit 2: Fix Applied)**

|                                               Build Status                                                |                                                                                                         Success Logs                                                                                                         |
| :-------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
| <img src="https://github.com/user-attachments/assets/0c5a251f-bfd8-4abb-b6b9-b04a06c6a816" width="400" /> | <img src="https://github.com/user-attachments/assets/11658b41-1176-4ebf-86e7-a2b6a73f511a" width="400" /> <br><br> <img src="https://github.com/user-attachments/assets/1145c155-e57a-4a2d-adca-ec7028f21760" width="400" /> |

Use code with caution.

## Breaking changes

<!-- choice -->

- [ ] No
- [x] Yes — described below
<!-- /choice -->

**If yes, describe the breaking changes and migration path:**
Genuine Stripe webhooks and API clients are not affected, but this needs a config change before release. `STRIPE_WEBHOOK_SECRET` must be set to the real signing secret (`whsec_...` from the Stripe dashboard) in staging and production **before** deploying. Until it is set, every Stripe webhook (subscriptions and credit top-ups) returns 500, on purpose, so that unsigned requests are never accepted. Requests with a missing or invalid signature now get 400.

Not changed (suggested follow-up): the "already processed" check is not atomic, so two deliveries of the same event at the same moment could both add credits. A unique index on the session id would fix it.
