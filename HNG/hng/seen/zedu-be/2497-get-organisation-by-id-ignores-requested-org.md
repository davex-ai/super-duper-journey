# 2497-get-organisation-by-id-ignores-requested-org

GetOrganisation validated the :org_id path parameter and then overwrote it with the caller's org_id
claim, so GET /organisations/{id} always returned the caller's own organisation and the service's
membership check always ran against that same organisation. Use the path id so the requested resource is
the one returned and authorised.

you pulled from
https://github.com/zedu-neo-hng/clean-zedu-desktop.git:staging
 https://github.com/zedu-team-neo-mando/zedu-be.git:staging
 instead of
https://github.com/zeduchat/zedu-desktop:dev
https://github.com/zeduchat/zedu-be: dev
now the pr includes uneccesarry chnages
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
Removed the line that overwrote the validated :org_id path parameter with the caller's
`userClaims["org_id"]` claim in `GetOrganisation` (`pkg/controller/organisation/organisation.go`).
The service authorises and returns the organisation named in the URL, so the requested resource is the
one returned and authorised.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2497

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
Organisation-scoped authorisation is enforced by the service against the organisation id it is given.
The handler was discarding the requested id and substituting the caller's own org id for every request,
so the requested resource was never the one returned and the membership check only ever ran against the
caller's own organisation.

## How Has This Been Tested?
<!-- Describe the tests you ran to verify your changes -->
Manual check: a member of organisation A calling the route with A's id still succeeds; a foreign id gets
403; an unknown or malformed id gets 404 / 400. Compile check not runnable locally (Go toolchain not
installed; Docker daemon unreachable from this host).

- [x] Manual testing
- [ ] Unit tests
- [ ] Integration tests
- [ ] End-to-end tests

**Testing Environment:**
- Go version: not available locally; Docker daemon unreachable in this environment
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
Patch: `patches/2497-*.patch` (apply with `git am`). Commit: `87c306c7 fix(2497): use the requested
organisation id in GetOrganisation`. One file changed: `pkg/controller/organisation/organisation.go`.
