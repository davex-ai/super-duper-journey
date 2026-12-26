# [Bug] Desktop: error messages show raw exception text such as "Unknown error: type 'Null' is not a subtype..."

**Reporter:** <Your name> (@<your-handle>)

**Team:** <Your team>

**Project:** Zedu Desktop - Bug report

**Suggested priority:** Low

## Summary / Description

When something unexpected goes wrong (not a normal server error), the app shows the technical exception text to the user, prefixed with "Unknown error:" or "Parsing error:".

## Why Is This Ticket Needed?

Users see Dart internals such as type-cast errors or file paths. These messages mean nothing to them, look broken, and may leak implementation details. The same text then ends up in toasts and error labels because the screens show `friendlyMessage` directly.

**Proof:**

Found by reading the code (not yet run on a device). `friendlyMessage` returns `'Unknown error: $message'` and `'Parsing error: $message'` (lines 49 and 50). The auth data source wraps unexpected exceptions with `ApiFailure.unknown(error)`, whose message is `error.toString()` (lines 141, 166, 199, 225 and 355), and `ApiFailure.unknown` is used 19 times across `lib/`. `ApiFailure.fromParsingError` adds `Could not parse response: <error>`. In `api_client.dart` the cast `responseData as T` can also throw a type error that ends up in this path.

**Reference Code:**

- `lib/core/api_utils/api_failure.dart`, lines 39 to 52 (commit `<commit-sha>`)
- `lib/features/auth/data/datasource/auth_remote_datasource.dart`, lines 141, 166, 199, 225 and 355 (commit `<commit-sha>`)
- `lib/core/api_utils/api_client.dart`, lines 111 to 125 (the cast is on line 123) (commit `<commit-sha>`)

## Details

**Current behavior:** The user-facing text for unknown and parsing failures contains the raw exception.

**What needs to happen:** Show one generic message such as "Something went wrong. Please try again." for the unknown and parsing kinds, and keep the technical details in the log only (`AppLogger`). Messages for the `client` kind (a clear message from the server, such as "Invalid credentials") stay as they are.

**Out of scope for this ticket:** Changing server error wording, and adding a bug-report button.

## Steps to Reproduce

1. Point the app at a test server that answers `/auth/login` with `200` and a body that has no `data` field.
2. Try to sign in.

**Expected:** A friendly message such as "Something went wrong. Please try again."

**Actual:** The login screen shows text like "Parsing error: Could not parse response: type 'Null' is not a subtype of type 'Map<String, dynamic>' in type cast".

## Acceptance Criteria

- [ ] Unknown and parsing failures show one generic friendly message.
- [ ] The technical detail is still written to the log.
- [ ] Messages from the server for normal 4xx errors are still shown.
- [ ] A unit test checks `friendlyMessage` for every `ApiFailureKind`.

## Links / Screenshots

- `lib/core/api_utils/api_failure.dart`, lines 39 to 52 (commit `<commit-sha>`)
- `lib/features/auth/data/datasource/auth_remote_datasource.dart`, lines 141, 166, 199, 225 and 355 (commit `<commit-sha>`)
- `lib/core/api_utils/api_client.dart`, lines 111 to 125 (the cast is on line 123) (commit `<commit-sha>`)

_Replace the commit placeholder and file references with GitHub permalinks before filing._
