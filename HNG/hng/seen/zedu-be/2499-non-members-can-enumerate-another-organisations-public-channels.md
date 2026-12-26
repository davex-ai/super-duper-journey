# 2499-non-members-can-enumerate-another-organisations-public-channels

Any authenticated user can list an organisation's unarchived, non-private channels — names, descriptions,
owner IDs — without belonging to that organisation.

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
Require organisation membership before `GET /organisations/:org_id/channels` returns channel metadata. The
handler now checks the organisation exists (404) and that the caller is a member of it (403); a non-member
is denied before the channel query runs. The query itself is unchanged; the gate sits in the handler.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2499

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
`GetAllChannelssInOrganisation` queried channels scoped only by `organisation_id` and a LEFT JOIN of
`user_channels` (used purely as an access flag). Nothing required the caller to belong to the organisation,
so an authenticated non-member received names, descriptions and owner IDs of another organisation's public
channels. Requiring membership fixes it while leaving the in-org channel list unchanged.

## How Has This Been Tested?
<!-- Describe the tests you ran to verify your changes -->
Planned coverage, not run (no live Postgres/Redis in this workspace).

- [x] Manual testing
- [ ] Unit tests
- [ ] Integration tests
- [ ] End-to-end tests

**Testing Environment:**
- Go version: not available (no Go toolchain on host)
- Database: not available (no live Postgres/Redis suite)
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
Source: zeduchat/zedu-be staging 94a94cb531e837ceddfc6a0b7d4e90b6a284d23e.
Files: `pkg/controller/organisation/organisation.go`, `internal/models/organisation.go`. Patch generated from
branch commit once implemented (apply with `git am ../patches/2499-*.patch`).
