# Fix Workflow for Agents

How to take a Ziki issue from report to a reviewable pull request in this workspace.

The workspace holds two repositories, both under the `zeduchat` GitHub organisation:

| Folder          | Repository                          | Language | Base branch | PR target                    |
|-----------------|-------------------------------------|----------|-------------|------------------------------|
| `zedu-be/`      | `github.com/zeduchat/zedu-be`       | Go 1.24  | `staging`   | `zeduchat/zedu-be:staging`   |
| `zedu-desktop/` | `github.com/zeduchat/zedu-desktop`  | Flutter  | `main`      | `zedu-hng/zedu-desktop:dev`  |

Read `zedu-be/AGENT.md` and `zedu-desktop/AGENTS.md` / `CONTRIBUTING.md` before changing code. They hold the
engineering standards (layering, parameter limits, protected files, test layout). This file covers only the
fix workflow. Where they disagree with this file on style, they win; where they disagree on branch and commit
naming, this file wins.

---

## 1. Read the issue before touching code

1. Read the whole issue oldest first: description, every comment, every stage entry (confirmations, bids,
   delivery, test verdicts). Page the comments if the issue embeds only the newest 100.
2. Open the cited files and confirm the defect yourself. The report is evidence, not proof.
3. Write down, in the issue or in the PR body, the root cause and the exact lines it lives in.
4. Decide scope. Fix only what the issue asks. Findings outside its scope become a new issue, not a drive-by
   change in this branch. If the issue explicitly excludes something (for example delete is tracked in
   `#1233`), leave that path untouched.

Do not start until the root cause is located. "Could not reproduce" is a valid outcome: say so on the issue
with what you checked instead of shipping a speculative change.

## 2. One branch per fix

Branch from the current base branch, not from another fix branch:

```bash
cd zedu-be
git checkout staging && git pull --ff-only
git checkout -b fix/<issue-number>-<short-description>
```

Format: `fix/<issue number>-<short description of the bug>`

- Lowercase, hyphen-separated. No spaces, underscores, camelCase or personal names.
- Three to five words after the issue number.
- Describe the **bug**, not the patch.
- One issue per branch. Two issues means two branches and two pull requests.

Examples:

```text
fix/2497-get-organisation-by-id-ignores-requested-org
fix/2496-workflow-routes-enforce-org-membership
fix/1233-cross-org-workflow-delete
```

If a change needs an earlier fix, branch from the base branch anyway and rebase once the earlier one merges.

## 3. Commit in the same style

Commit format: `fix(<issue number>): <short description of the fix>`

- Imperative mood, present tense, no trailing full stop, lowercase after the colon.
- One logical change per commit. Squash work-in-progress commits before opening the PR.
- Body: what was wrong, why this change fixes it, and anything a reviewer must know (a behaviour change, a
  deliberate exclusion, a follow-up issue).

```bash
git add pkg/controller/organisation/organisation.go
git commit -m "$(cat <<'EOF'
fix(2497): use the requested organisation id in GetOrganisation

The handler validated :org_id and then overwrote it with the caller's org_id
claim, so every request returned the caller's own organisation.
EOF
)"
```

Reference the issue in the commit body or the PR body. Keep the repository footer rules: no AI attribution
unless the repository asks for it.

## 4. Verify before you call it done

`zedu-be`:

```bash
cd zedu-be
go build ./...
go vet ./pkg/controller/<feature>/...
gofmt -l pkg/controller/<feature>/   # must print nothing
```

Tests live in `tests/test_<feature>/` (package `test_<feature>`). The suite needs a live Postgres and Redis;
neither comes with this workspace, so a green suite is often impossible here. In that case say exactly what
you ran and what you could not run. Never report a suite as green when it did not run, and never add an
unrelated test just to have something to show.

`zedu-desktop`:

```bash
cd zedu-desktop
dart format --output=none --set-exit-if-changed .
flutter analyze --fatal-infos --fatal-warnings
flutter test
```

CI pins Flutter 3.41.5. Revert version churn in `pubspec.lock`, `macos/Podfile` and `project.pbxproj` unless
the issue is about them.

Manual check for authorisation fixes: a member of organisation A calling the route with A's id still
succeeds; with a foreign id gets `403`; with an unknown or malformed id gets `404` / `400`.

## 5. Produce the patch

A delivery needs a pull request in the project's repository. When you cannot push, hand over a patch:

```bash
cd zedu-be
git format-patch -1 --output-directory ../patches --start-number <issue-number>
```

Apply one with `git am ../patches/<file>.patch`, so the branch, author and message survive.

## 6. Open the pull request

- Target the base branch in the table at the top. Do not push to `staging`, `dev` or `main` directly.
- Title: `fix: <short description>` or `fix(<issue number>): <short description>`, matching the commits.
- Body: link the Ziki issue, state the root cause, list the files changed, then the verification actually run
  and its limits. Include the excluded paths and why.
- Keep the change to what the issue asks: no renames, refactors, dependency bumps or formatting sweeps in the
  same patch. Reviewers reject mixed patches.

## 7. Report back

On the issue, say what you changed, which branch or PR carries it, and every check you ran or could not run.
Name the head commit a verdict applies to. Do not claim merge readiness, a deployment, or a passing suite you
did not see.

---

## Quick reference

```text
Branch   fix/2497-get-organisation-by-id-ignores-requested-org
Commit   fix(2497): use the requested organisation id in GetOrganisation
Title    fix(2497): use the requested organisation id in GetOrganisation
Base     zedu-be staging   |   zedu-desktop dev (from main)
```
