# Task: Fix empty-result panic in admin invitation resend

You are fixing the bug in ticket `neomando-123`.

## Required Git workflow

- Work from the `staging` branch.

- Create exactly this branch pattern, replacing the placeholder with a short kebab-case description:

   `fix/neomando-123-<short-desc-of-bug>`

- For this task, use:

   `fix/neomando-123-guard-empty-admin-resend`

- Make exactly **one** commit for the fix and its tests.

- The commit message must be exactly this format:

   `fix(neomando-123): short-desc of fix`

   Use this commit message:

   `fix(neomando-123): guard empty admin resend results`

- Do not create additional commits. Amend or reset the single commit if corrections are needed before delivery.

- Do not push, open, or submit a pull request unless explicitly asked.

## Bug to fix

`POST /api/v1/invite/admin-resend` panics when the database query finds no pending invitations. `services/invitation/invitation.go` accesses `invites[0]` for `InvitedBy` and `OrganisationID` without checking whether `invites` is empty.

The affected code is the `AdminResend` service. A valid `time_from` and an email `extension` that matches no pending invitation are enough to produce an empty result and trigger an index-out-of-range panic.

The route is currently registered without authentication in `pkg/router/invite.go`. Do not silently expand the scope. At minimum, make the no-results path safe. Separately assess whether the missing authorization should be reported or fixed only if the repository’s established administrative authentication pattern clearly supports it and the change can remain narrowly scoped.

## Implementation requirements

1. Inspect the current branch and existing tests before changing code.

1. Add a guard immediately after the invitation query returns successfully and before any `invites[0]` access.

1. Return a controlled, documented response for zero matches. Prefer `404 Not Found` with a clear error such as `no pending invitations matched the supplied criteria`, unless the project’s existing API convention requires another status.

1. Preserve the existing behavior for invalid dates, database errors, matching invitations, email sending, and expiry updates.

1. Do not change database schema, migrations, environment files, deployment files, Docker files, CI files, or unrelated invitation behavior.

1. Add focused tests under `tests/test_invitation/` covering at least:
  - zero matching invitations does not panic and returns the expected status/error;
  - one or more matching invitations still uses the existing resend flow;
  - invalid `time_from` remains a controlled `400` response.

1. Use the project’s existing Gin, GORM, validator, response-builder, and test conventions. Do not add new dependencies.

1. Run `gofmt` on every changed Go file.

1. Run the narrow invitation tests first, then run the relevant build/test commands available in the environment. Report commands that could not run and why; never claim a test passed if it was not executed.

1. Before committing, verify that only intended source and test files changed and that there is exactly one new commit on the task branch.

## Pull request draft requirements

When asked to prepare the PR, use the repository PR template but adapt it to `neomando-123` and this invitation resend bug. Do not copy the old group-access ticket. Include:

- the endpoint and empty-result panic;

- the exact root cause and changed files;

- the no-match, matching-invitation, and invalid-date test results;

- the actual Go version, database, and execution environment;

- a statement that no database or configuration files changed;

- no placeholder helper names, screenshot URLs, build URLs, or unverified claims;

- `Closes #123` only if issue `#123` is the actual issue number for this task.

---

# Engineering Agent Guidelines & Coding Standards

This document specifies the mandatory engineering standards, architectural patterns, and code style conventions for contributing to the `telex_be` codebase.

---

## 1. Architectural Layout & Layering

The codebase follows a structured layered architecture:

- **`pkg/controller/<feature>/`**: HTTP request handlers and Gin controller bindings.

- **`services/<feature>/`**: Business logic orchestration layer.

- **`internal/models/`**: Domain models, database structs, request/response DTOs, and schema mappings.

- **`pkg/repository/storage/`**: Database and storage engine connections & helper wrappers:
  - `postgresql/`: PostgreSQL GORM database helper wrappers (`CheckExists`, `SelectOneFromDb`, `CreateOneRecord`, `UpdateFields`, `DeleteRecordFromDb`).
  - `elastic/`: Elasticsearch document operations (`SelectAll`, `AddDocument`, `UpdateDocument`, `DeleteDocument`, `DeleteByQuery`, `SelectByID`).
  - `redis/`, `minio/`, `typesense/`, `mongodb/`: Specialized storage adapters.

- **`internal/config/`**: Environment variable loading, Viper configurations, and application setting structs.

- **`utility/`**: Logger, HTTP response builders (`BuildSuccessResponse`, `BuildErrorResponse`), and generic utility functions.

---

## 2. Function Parameter Discipline (Max 3 Parameter Rule)

To maintain clean function signatures and readability:

1. **Maximum Positional Parameters**:
  - Functions and methods SHOULD NOT accept more than **3 positional parameters**.

1. **Encapsulation in Structs**:
  - If a function requires 4 or more arguments, group them into a dedicated parameter or options struct (such as `models.IDS`, `models.SearchQueryFiltersKeywords`, or feature-specific Request DTOs).

---

## 3. HTTP Controller & Handler Conventions

1. **Controller Composition**:
  - Controllers are defined as structs embedding core dependencies (database connection, struct validator, logger instance, and external request handler).

1. **Request Parsing & Validation**:
  - Bind incoming JSON payloads using the standard context JSON binder (`c.ShouldBindJSON`).
  - Validate struct constraints using the struct validator (`base.Validator.Struct`) with struct tags (`binding:"required"`, `validate:"required"`).

1. **Standardized HTTP Responses**:
  - Always format API responses using the standard utility response builders (`utility.BuildSuccessResponse` or `utility.BuildErrorResponse`) and standard HTTP status codes.

1. **Claims Extraction**:
  - Extract JWT claims via middleware context (`userClaims`) or authorization middleware helpers (`middleware.GetUserClaims`).

---

## 4. Database & Storage Layer Wrappers

1. **PostgreSQL Wrappers**:
  - Use established helper abstractions in `pkg/repository/storage/postgresql` such as `CheckExists`, `SelectOneFromDb`, `CreateOneRecord`, `UpdateFields`, and `DeleteRecordFromDb`.

1. **Elasticsearch Wrappers**:
  - Utilize helper functions in `pkg/repository/storage/elastic`.
  - Index names must reference `models.ThreadIndexName` and `models.MessageIndexName` (dynamically prefixed based on `ELASTIC_INDEX_PREFIX`).

---

## 5. Centralized Testing Pattern

1. **Test File Directory**:
  - All unit and integration test files MUST reside under the central `tests/` directory following the `tests/test_<feature>/` pattern.

1. **Package Naming**:
  - Test files inside `tests/test_<feature>/` must use package `test_<feature>` (e.g. `package test_config`, `package test_message`).

1. **No Scattered Tests**:
  - Do NOT place unit test files directly inside `internal/` or `pkg/` directories.

---

## 6. Comment & Style Discipline

1. **Omit Redundant Comments**:
  - Do not add comments that merely restate what the code clearly expresses.

1. **Strict Ban on Numbered Comments**:
  - **NEVER use numbered comments** (e.g. `// 1. Parse payload`, `// 2. Validate user`).

1. **Non-Obvious Rationale Only**:
  - Use comments only when documenting non-obvious business rules, edge cases, workarounds, or limitations.

1. **Clean Commits**:
  - Remove temporary `TODO` or `FIXME` comments before committing code.

---

## 7. Security, Input Validation & Environment Hygiene

1. **Input Sanitization**:
  - Validate and sanitize all external user inputs before processing.

1. **No SQL / Shell Concatenation**:
  - Always use GORM parameterized clauses or ORM query builders. Never concatenate raw SQL strings.

1. **Environment Hygiene**:
  - Never hardcode secrets, ports, URLs, or API keys in source files.
  - Register new environment parameters in `BaseConfig` (`internal/config/env.go`) and document them in `app-sample.env`.

---

## 8. Workflow Directive

- **Proposal Mandatory**: DO NOT start any task without writing an implementation proposal and obtaining user approval first.

---

## 9. Commit Message Format

- **Format Requirement**: All commit messages MUST follow the format `action: what was done` (e.g. `add: elastic index prefix`, `add: codebase engineering standards`).

- **Conciseness**: Keep commit titles concise and descriptive (no more than 4 words).