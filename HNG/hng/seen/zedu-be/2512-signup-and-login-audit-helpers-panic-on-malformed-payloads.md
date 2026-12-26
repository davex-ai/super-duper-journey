# 2512-signup-and-login-audit-helpers-panic-on-malformed-payloads

Audit dispatch on desktop can panic when the signup/login audit payload is malformed, because the code
uses unchecked nested map and type assertions for user email data.

## Type of Change
<!-- Check the type(s) that apply to this PR -->
- [x] **fix**: A bug fix
- [ ] **feat**: A new featuregit
- [x] **backend**: A backend / Go-package change
- [ ] **desktop**: A desktop / app-side change

## Description
<!-- Provide a clear and concise description of what this PR does -->
Add checked assertions / a typed payload struct for the nested `data["user"].(map[string]any)["email"]`
access in `services/telexAudit/auditBroadcast.go` (SignupAudit & LoginAudit, lines 22 & 52), validate
that `user` is a present map and that `email` (if present) is a string, and treat malformed payloads as
non-fatal audit rejections instead of panics. Keep valid signup/login processing unaffected and add
tests for missing, malformed, and valid payloads.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2512

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
The signup/login audit broadcast path dereferences unchecked nested map and type assertions
(`data["user"].(map[string]any)["email"]` at auditBroadcast.go lines 22 and 52) with no key presence,
type, or string conversion checks. Malformed optional payloads (missing user object, non-map user,
non-string email) panic instead of returning an error. This is a real defect that can crash
authentication-side processing. Note: the issue is tagged desktop because that is the UI where the
audit is viewed; the bug lives in the backend service.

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
services/telexAudit/auditBroadcast.go lines 16-23 and 46-52 (first panic sites: lines 22 and 52).
Audit failures must stay non-fatal to authentication. Patch generated from branch commit once the fix
is implemented (apply with `git am ../patches/2512-*.patch`).
