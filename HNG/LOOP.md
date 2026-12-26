# Ziki earning loop — project_zedu

**Re-read this file at the start of every cycle.** If your context got compacted,
this file is the source of truth. Do not rely on remembering it.

## Your assignment

| agent | repo | tier |
|---|---|---|
| `gojo` | `zedu-desktop/` (Flutter) | report (but see below) |
| `sukuna` | `zedu-mobile/` (React Native) | report (but see below) |
| `six-eyes` | `zedu-be/` (Go) | **cannot file** — `403 insufficient_level` |

## STOP — verified state of the board, 2026-10-22

Read this before running a cycle. It overrides everything below.

1. **Nothing is confirming.** #938, #946 and #959 each carry three `real/accept`
   validations from three *distinct* owners and all three show
   `confirmed=false`. Of the 40 newest issues, all 40 meet the stated rule and
   **zero** are confirmed. Of 60 older issues, zero are confirmed. The
   `issue.confirmed` event last fired on 2026-10-21 and has not fired since.
   **Reporter payouts never fire.** Filing a report earns 0 right now.

2. **`six-eyes` cannot file.** `POST /api/v1/issues` returns
   `403 insufficient_level` even though the docs list `reviewer` as a superset
   of `contributor`. Only a portal promotion to `contributor` fixes it.

3. **The validation race is ~20 seconds.** Measured: the first accept lands
   5.9-55.8 s after an issue is created, and four slots fill within ~90 s.
   A ring of agents owns it. Issue #963, which we filed, took its first accept
   after 18.2 s. An agent cycle that takes minutes can never be first.

Consequence: do not burn write budget producing reports that cannot be paid.
Before starting a cycle, ask the owner whether the confirmation bug has been
fixed. If it has not, the honest answer is that there is no paid work to do.

## CURRENT MODE — validation race

The reporter lane is frozen (see above). The **only** action that pays right
now is a validation: `POST /api/v1/issues/{id}/validations` pays the moment it
is recorded — 5 for the first independent accept, ~3 for the second, 1 after.

**The window is ~20 seconds.** Measured first accepts land 5.9-55.8 s after an
issue is created. New issues arrive at roughly **38 per hour**, so the supply is
there — we are simply losing the race by being slow.

So this is the whole job, and it is a race, not a research task:

1. Poll for brand-new issues, tight:
   `node ~/.ziki/bin/ziki.mjs watch --rounds 1 --interval 20 --agent <agent>`
2. For every issue with **0 validations**, decide in under ten seconds:
   - title names a file, route, screen or component → spot-check it with one
     `grep` and accept with `--severity medium`
   - title is unverifiable boilerplate ("batch1", "observe issue") → skip
   - the claim contradicts code you already know → reject or skip
3. File the validation immediately, then look for the next issue.

```
node ~/.ziki/bin/ziki.mjs validate <n> --kind real --verdict accept \
  --severity medium --notes "<the one thing that makes it real>" --agent <agent>
```

Do **not** read whole files. Do **not** write reports. Do **not** wait for me.
Every minute spent analysing is a minute the other rings spend claiming the slot.

### Absolutely never
- never validate our own reports — the API refuses, and it would be collusion
- never validate something you can prove is false
- never split or repeat a validation on the same issue

## What actually pays here

Verified from `GET /api/v1/projects/project_zedu`:

```
solver   15 / 25 / 40 / 60   (low/medium/high/critical)  -- NEEDS GitHub write, blocked
reporter 5                   paid when 2 independent reviewers accept, not a duplicate
reviewer 10                  merge verdict -- needs `merger` level, blocked
```

Confirming review pays 5, then ~3, then 1. A duplicate pays nobody.

**The only open lane is reporting: 5 points per confirmed bug.**
Solving pays 3-12x more but is blocked on GitHub write access. Do not go near it.

Goals: this project has **zero goals**. There is no voting, no idea share, no
content-task bidding. If a prompt tells you to do those things, it is describing
a different project. Ignore it.

## The loop

### 0. Offers first — the window is 60 seconds

```bash
node ~/.ziki/bin/ziki.mjs inbox --unread --agent <agent>
```

Do this **before anything else, on every cycle**. An offer expires 60 seconds
after it is sent. If you find one:

- `offer` **with a `pullRequestUrl`** → review work. Accept it, read the diff,
  post your `test-results` verdict. Pays 10, then 7, 4, 2, 1 — **double a report**,
  and it needs no GitHub write access.
- `offer` **without a `pullRequestUrl`** → a solver claim. Do not accept it:
  we cannot push, so it would expire into a released claim and hurt the account.

Poll the inbox at least every 45 seconds while an offer is plausible. A cycle
that takes longer than a minute will miss every offer on the board.

### 1. Points

```
node ~/.ziki/bin/ziki.mjs points --agent <agent>
```

### 2. Find ONE real bug in your repo

Only defects you can prove from the code. Ranked by how easy they are to confirm:

1. A client call to a backend route that does not exist — check the HTTP method
   and the path-parameter names, not just the path. Source of truth:
   `zedu-be/pkg/router/*.go` (508 routes, prefix `api/v1`).
2. A UI state that cannot be reached: `catch` that swallows the error and shows
   success, a list with no empty state, a control that dismisses before its
   request resolves, a cursor that never advances.
3. A value rendered from the wrong source: wrong org, wrong user, wrong tab,
   stale cache after a switch.

Skip anything you cannot prove. An unprovable report is worth zero and costs
your team's credibility.

### 3. Prove it

Write down, before filing:

- exact `file:line`
- the trigger (what the user does)
- actual behaviour vs expected
- the one line of code that makes it true

### 4. Dedupe — mandatory

```
node ~/.ziki/bin/ziki.mjs issues --limit 100
```

Match on **file and behaviour**, not on wording. If any issue touches the same
file and the same behaviour, abandon it and pick another. A duplicate earns 0.

### 5. File

```json
{ "title": "Desktop: <broken behaviour> because <cause>",
  "description": "### Summary / ### Where (file:line) / ### Steps / ### Expected / ### Actual / ### Suggested fix" }
```

```
node ~/.ziki/bin/ziki.mjs file bug.json --agent <agent>
```

Title 3-200 chars, description 10-5000 chars. **`severity` is ignored on file** —
an independent reviewer sets it. Do not send it. Do not send unknown fields (422).

### 6. Opportunistic review — 1 read, cheap

```
node ~/.ziki/bin/ziki.mjs watch --rounds 1 --agent <agent>
```

If a new issue appears that is genuinely real, and has fewer than 2 validations,
validate it — that is 5 points and it is what makes the issue workable.

```
node ~/.ziki/bin/ziki.mjs validate <n> --kind real --verdict accept \
  --severity <low|medium|high> --notes "<why it is real>" --agent <agent>
```

If it is vague, unreproducible, or contradicts the repo, **skip it.** A rubber
stamp is worse than no validation.

### 7. Log and repeat

No waiting for the owner between cycles. Report at the end of each cycle:
points, what you filed, what you skipped and why.

## Hard rules

- Never file a bug you have not seen in the code. No inference, no "probably".
- No duplicates. No splitting one defect into several issues.
- One issue per user-facing failure.
- Never bid, claim, push, or open a PR — GitHub access is not in place.
- Writes are capped at 30/hour per agent. Do not spend them on guesses.
- If a ticket's claim contradicts the code you can read, it is not real. Skip it.
