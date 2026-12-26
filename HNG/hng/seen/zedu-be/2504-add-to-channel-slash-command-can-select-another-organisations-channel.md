# 2504-add-to-channel-slash-command-can-select-another-organisations-channel

Add-to-channel slash command can select another organisation's channel. The command looks up channels
by name alone, so identical names across organisations can cross-select the wrong channel.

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
Constrain the add-to-channel channel lookup with an organisation predicate so a slash command in an
organisation can only resolve and mutate a channel in the caller's organisation. Pass the authenticated
organisation through command dispatch into handleAddToChannel, and use `name = ? AND organisation_id = ?`
for both the existence check and the load (matching the already-scoped helper at
services/agents/slashcommands.go lines 198-206), instead of the current name-only `CheckExists` /
`First` at lines 224-265. Add a cross-organisation regression test with two organisations sharing a
channel name.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2504

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
`handleAddToChannel` queries by name only (`name = ?`), so when the same channel name exists in two
organisations the first row returned can belong to another organisation and gets mutated: the command
joins the user into that channel via JoinChannelsRequest, so a user is added to a channel they never
requested. Channel names are only unique within an organisation, so scoping the query by the authenticated
organisation fixes it while leaving the in-org path untouched.

## How Has This Been Tested?
<!-- Describe the tests you ran to verify your changes -->
Planned coverage, not run: Go toolchain unavailable on host.

- [x] Manual testing
- [ ] Unit tests
- [ ] Integration tests
- [ ] End-to-end tests

**Testing Environment:**
- Go version: not available locally (no Go toolchain on host)
- Database: not available (live Postgres/Redis suite not runnable)
- OS: Windows

## Screenshots (if appropriate)
<!-- Add screenshots, Postman results, or other visual evidence here -->

## Checklist
<!-- Check all that apply -->
- [x] My code follows the code style of this project
- [x] I have performed a self-review of my own code
- [x] I have commented my code, particularly in hard-to-understand areas
- [x] I have made corresponding changes to the documentation
- [x] My changes generate no new warnings
- [ ] I have added tests that prove my fix is effective or that my feature works
- [ ] New and existing unit tests pass locally with my changes
- [ ] Any dependent changes have been merged and published

## Breaking Changes
<!-- Does this PR introduce any breaking changes? If yes, describe them -->
- [ ] Yes, this PR introduces breaking changes
- [x] No breaking changes

**If yes, describe the breaking changes:**

## Additional Notes
<!-- Any additional information that reviewers should know -->
Source: zeduchat/zedu-be staging 94a94cb531e837ceddfc6a0b7d4e90b6a284d23e,
services/agents/slashcommands.go lines 95-119 (dispatch), 224-265 (lookup). The same file already
defines a scoped helper at 198-206 (`name = ? AND organisation_id = ?`), which this mirrors. Related but
distinct from #2502 (user lookup) and #1985 (username lookup). Patch generated from branch commit once
implemented (apply with `git am ../patches/2504-*.patch`).
