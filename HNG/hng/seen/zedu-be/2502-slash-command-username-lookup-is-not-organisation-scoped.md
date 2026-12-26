# 2502-slash-command-username-lookup-is-not-organisation-scoped

Slash-command username lookup is not organisation-scoped. Slash commands resolved a username globally, so a
name that also existed in another organisation could resolve to a non-member and be mutated.

## Type of Change
<!-- Check the type(s) that apply to this PR -->
- [x] **fix**: A bug fix
- [ ] **feat**: A new feature
- [ ] **docs**: Documentation only changes
- [ ] **style**: Changes that do not affect the meaning of the code (white-space, formatting, etc)
- [ ] **refactor**: A code change that neither fixes a bug nor adds a feature
- [ ] **perf**: A code change that improves performance
- [ ] **test**: Adding missing tests or correcting existing tests
- [ ] **build**: Changes that affect the build system or external dependencies
- [ ] **ci**: Changes to CI configuration files and scripts
- [ ] **chore**: Other changes that don't modify src or test files
- [ ] **revert**: Reverts a previous commit

## Description
<!-- Provide a clear and concise description of what this PR does -->
`getUserByUsername` now takes the caller's organisation and resolves a username only inside it. It filters
profiles by `(user_name, organisation_id)`, rejects a username that matches more than one profile in that
organisation instead of taking the first row, and requires an active `org_user_managements` membership. The
organisation is taken once from `req.Context["org_id"]` in `ProcessSlashCommand` (populated by the handler
from the authenticated claims) and passed to every handler that resolves a target user: add-to-channel,
remove-from-channel, banish-from-channel, restore-channels, promote, demote and add-to-all-org-channels.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2502

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
`getUserByUsername` (services/agents/slashcommands.go) queried `profiles` by `user_name` alone and loaded the
first match, then loaded the user by `profile.Userid`. Nothing tied the profile to the caller's organisation,
so with the same username present in two organisations, or a username that only exists in another
organisation, every user-targeting slash command could resolve and mutate the wrong account. Because the
lookup was global, the ambiguity was resolved silently by row order rather than by tenancy.

Scoping the query by organisation and requiring an active membership fixes it at the single lookup every
command shares, without changing command syntax or the response shapes. The explicit ambiguity error replaces
a silent first-match pick for the case where two profiles in the same organisation share a username.

Reference: services/agents/slashcommands.go, `ProcessSlashCommand` (dispatch) and `getUserByUsername`.

## How Has This Been Tested?
<!-- Describe the tests you ran to verify your changes -->
Not run: this host has no Go toolchain (`go` and `gofmt` are not on PATH, the Docker daemon is not running,
and the `golang:1.24` image used earlier is therefore unavailable). The change was verified by source
inspection only: every `getUserByUsername` call site was updated, no other caller exists, and no new import
was needed.

- [ ] Manual testing
- [ ] Unit tests
- [ ] Integration tests
- [ ] End-to-end tests

**Testing Environment:**
- Go version: not available locally (no Go toolchain on host)
- Database: not available (live Postgres/Redis suite not runnable)
- OS: Windows

Planned coverage once a toolchain is available: a username present only in another organisation must fail with
"user is not an active member of this organisation"; the same username in both organisations must resolve to
the caller's organisation's user; two profiles with the same name in one organisation must return the
ambiguity error.

## Screenshots (if appropriate)
<!-- Add screenshots, Postman results, or other visual evidence here -->

## Checklist
<!-- Check all that apply -->
- [x] My code follows the code style of this project
- [x] I have performed a self-review of my own code
- [x] I have commented my code, particularly in hard-to-understand areas
- [ ] I have made corresponding changes to the documentation
- [x] My changes generate no new warnings
- [ ] I have added tests that prove my fix is effective or that my feature works
- [ ] New and existing unit tests pass locally with my changes
- [ ] Any dependent changes have been merged and published

## Breaking Changes
<!-- Does this PR introduce any breaking changes? If yes, describe them -->
- [x] Yes, this PR introduces breaking changes
- [ ] No breaking changes

**If yes, describe the breaking changes:**
A slash command now fails for a username whose only membership is in another organisation, and for a user with
no per-organisation profile row in the invoker's organisation. Both were previously accepted by resolving the
wrong user. A username that matches more than one profile in the same organisation now returns a controlled
error instead of silently using the first row.

## Additional Notes
<!-- Any additional information that reviewers should know -->
Source: zeduchat/zedu-be staging aa21e2fa, services/agents/slashcommands.go. Channel lookups in the same
handlers are still name-only and are addressed separately by #2504; this patch deliberately changes only
target-user resolution. Patch: `../patches/2502-fix-2502-resolve-slash-command-usernames-within-the-.patch`.
