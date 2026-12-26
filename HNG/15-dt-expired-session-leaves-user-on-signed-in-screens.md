# [Bug] Desktop: when the session expires (401), the user stays on the signed-in screens with a dead token

**Reporter:** <Your name> (@<your-handle>)

**Team:** <Your team>

**Project:** Zedu Desktop - Bug report

**Suggested priority:** Medium

## Summary / Description

When any request returns 401, the app deletes the saved token and switches its auth state to unauthenticated, but nothing reacts to that change. The router has no guard, and only the login and sign-up screens listen to the auth state (and only for the "authenticated" change). The user stays on the home screen while every request fails.

## Why Is This Ticket Needed?

After a session expires, is revoked, or the server restarts with a new secret, the app keeps showing the chat UI with failed loads and generic errors, and nothing tells the user to sign in again. Because the token is already deleted, restarting the app is the only way out.

**Proof:**

Found by reading the code (not yet run on a device). `AuthInterceptor.onError` deletes the token on a 401 and calls `onUnauthorized`, which only sets `AuthStatus.unauthenticated` (`auth_notifier.dart` lines 18 to 21). `AppRouter` has no top-level `redirect` or `refreshListenable` (the only `redirect` is for the magic-link-sent page). `login_view.dart` (lines 38 to 41) and `sign_up_view.dart` (lines 40 to 43) listen only for the change to authenticated, and `HomeView` does not listen to the auth state at all. A manual logout works because it calls `context.go(AppRouter.login)` itself.

**Reference Code:**

- `lib/core/api_utils/auth_interceptor.dart`, lines 22 to 28 (commit `<commit-sha>`)
- `lib/features/auth/presentation/providers/auth_notifier.dart`, lines 18 to 21 (commit `<commit-sha>`)
- `lib/core/navigator/app_router.dart`, lines 18 to 73 (commit `<commit-sha>`)
- `lib/features/home/presentation/views/home_view.dart`, lines 1 to 30 (commit `<commit-sha>`)

## Details

**Current behavior:** A 401 mid-session changes state but the user stays where they are.

**What needs to happen:** Add a GoRouter `redirect` driven by the auth status (with a `refreshListenable`): when unauthenticated, send the user to the login page unless they are already on a public page (login, sign-up, magic link, forgot or reset password). While the status is `unknown`, wait. Show a short "Your session has expired. Please sign in again." message.

**Out of scope for this ticket:** Silent token refresh, and the offline-launch problem (#255).

## Steps to Reproduce

1. Sign in to the desktop app and open a DM or channel.
2. Invalidate the token on the server (log out from another client, or delete it in the database).
3. Click a channel or send a message so the app makes a request.

**Expected:** The app returns to the login screen with a message that the session expired.

**Actual:** The app stays on the home screen, and requests keep failing with errors.

## Acceptance Criteria

- [ ] A 401 on any request takes the user to the login screen.
- [ ] Public pages stay reachable while signed out, and signed-in pages are not reachable by route when signed out.
- [ ] A short session-expired message is shown once.
- [ ] The app does not redirect while the status is still `unknown`.
- [ ] A widget or router test covers the 401 case.

## Links / Screenshots

- `lib/core/api_utils/auth_interceptor.dart`, lines 22 to 28 (commit `<commit-sha>`)
- `lib/features/auth/presentation/providers/auth_notifier.dart`, lines 18 to 21 (commit `<commit-sha>`)
- `lib/core/navigator/app_router.dart`, lines 18 to 73 (commit `<commit-sha>`)
- `lib/features/home/presentation/views/home_view.dart`, lines 1 to 30 (commit `<commit-sha>`)

_Replace the commit placeholder and file references with GitHub permalinks before filing._
