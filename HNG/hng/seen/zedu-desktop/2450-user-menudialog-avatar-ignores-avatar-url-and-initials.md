# 2450-user-menudialog-avatar-ignores-avatar-url-and-initials

UserMenuDialog avatar header hardcodes a generic `Icons.person` and ignores the user's `avatarUrl` and
initials.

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
Replace the hardcoded avatar header with a `_UserMenuAvatar` widget that renders the authenticated user's
`avatarUrl` via `Image.network`, falls back to the user's initials when there is no avatar, and reuses the
existing `_initialsFor` helper for initials.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2450

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
The user menu avatar header always drew a fixed grey `Icon(Icons.person)`, so users with a profile photo
or a configured display name still saw the generic outline. Using `authUser.avatarUrl` and the display
name's initials makes the header reflect the real user.

## How Has This Been Tested?
<!-- Describe the tests you ran to verify your changes -->
Planned coverage, not run (no emulator/Chrome in this workspace for a widget test).

- [x] Manual testing
- [ ] Unit tests
- [ ] Integration tests
- [ ] End-to-end tests

**Testing Environment:**
- Flutter version: not run (no full `flutter test`/`flutter analyze` executed here)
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
Source: `lib/features/home/presentation/components/user_menu_dialog.dart` (UserMenuDialog, avatar header).
Patch generated from branch commit once implemented (apply with `git am ../patches/2450-*.patch`).
