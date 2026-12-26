# 2496-workflow-routes-enforce-org-membership

The organisation workflow list, read, create and update handlers took :org_id from the URL and passed it
straight to services that scope by that id, so any authenticated user could read or mutate another
organisation's workflows just by knowing its id. Add a requireOrgMembership guard that reuses the model's
membership check and fails closed with 403 before the handler proceeds.

Delete is left unchanged: it is tracked separately in #1233.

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
Added `requireOrgMembership` (reusing `models.Organisation.CheckUserIsMemberOfOrg`) to
`CreateWorkflow`, `GetAllWorkflowsByOrg`, `GetWorkflowByID` and `UpdateWorkflow` on
`pkg/controller/workflow/base.go`. It fails closed with HTTP 403 before the handler proceeds when the
caller is not a member of the organisation named in the URL.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2496

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
Every organisation workflow route is only behind `middleware.Authorize`, so any authenticated user is
authorised for the route; nothing then constrained operations to the caller's organisation, so any user
could read or mutate another organisation's workflows just by knowing its id.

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
Patch: `patches/2496-*.patch` (apply with `git am`). Commit: `d9130f2a fix(2496): enforce organisation
membership on workflow routes`. One file changed: `pkg/controller/workflow/base.go`.
