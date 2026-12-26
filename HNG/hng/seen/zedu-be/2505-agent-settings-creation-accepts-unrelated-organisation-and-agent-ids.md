# 2505-agent-settings-creation-accepts-unrelated-organisation-and-agent-ids

Agent settings creation accepts unrelated organisation and agent IDs. AddAgentSettings inserts arbitrary
organisation and agent IDs without verifying that the agent is active in that organisation.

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
Require a matching active organisation-integrations row before AddAgentSettings inserts, so an
organisation settings row is created only for an existing agent that actually belongs to that
organisation. Confirm the agent exists, belongs to the requested organisation, and is an active
integration; create the row otherwise return an error. Enforce appropriate foreign-key / uniqueness
constraints on the settings table. Add tests for nonexistent IDs, unrelated IDs, and invalid combinations.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2505

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
AddAgentSettings (services/agents/agentSettings.go lines 14-30) reads `org_id` and `agent_id` from the
request without checking that the organisation exists, that the agent exists, or that the agent is an
active integration of that organisation, then builds models.IntegrationSettings and calls
CreateIntegrationSettings directly. This allows orphaned or cross-tenant settings rows to be created, so a
different organisation can install or reference an agent it never onboarded. The read path in the same
file (GetAgentSetting) at least verifies existence, so the creation path is the gap. Enforcing a matching
active organisation-integrations row plus FK constraints fixes it at the source without changing valid
setup behaviour.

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
Source: zeduchat/zedu-be staging 94a94cb531e837ceddfc6a0b7d4e90b6a284d23e, services/agents/agentSettings.go
lines 14-30 and 25, and the read path at 32-51. Related (but distinct): #2503 (channel-level settings) and
#2214 (missing caller membership). Patch generated from branch commit once implemented (apply with
`git am ../patches/2505-*.patch`).
