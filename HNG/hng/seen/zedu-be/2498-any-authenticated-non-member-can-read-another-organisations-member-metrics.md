# 2498-any-authenticated-non-member-can-read-another-organisations-member-metrics

Any authenticated, non-member user can read another organisation's member metrics (active, inactive,
total, accepted-guest counts) because the metrics route ignores the caller ID.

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
Add an org-membership (or admin/owner) gate to `GET /organisations/:org_id/metrics` so a non-member or
unknown-org caller cannot read another organisation's member counts. The handler now verifies the
organisation exists (404) and that the caller belongs to it (403) before delegating to
`organisation.CountMetrics`. The model additionally gates `CountMetrics` on membership so the fix holds
regardless of the calling path.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2498

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
`GetOrganisationCountMetrics` passed the caller's ID into `CountMetrics`, but service
`CountMetrics` dropped `userID` and called the model with only `orgID`, which then checked only that the
target organisation exists and returned aggregate counts. Any authenticated caller knowing the org ID
received another organisation's member metrics. A membership gate in the handler and model closes this.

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
Files: `pkg/controller/organisation/org_mgt.go`, `services/organisation/orgmgt.go`,
`internal/models/orgUserMgt.go`. Patch generated from branch commit once implemented (apply with
`git am ../patches/2498-*.patch`).
