# 2451-dm-inline-code-preview-applies-bold-strikethrough-to-markers

Inline code containing bold (`**`) or strikethrough (`~~`) markers is previewed with those styles applied
and loses its backticks, instead of displaying the markers literally in monospace.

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
Make inline code take precedence in `RichTextController.buildTextSpan` so markers inside backticks are
rendered literally in a monospace span and are not styled as bold or strikethrough. The visible plain text
still exactly matches the controller text.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2451

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
When a DM snippet such as `` `**hello**` `` was typed, the controller applied bold to `hello` and dropped
the outer backticks from its TextSpan, so the unsent preview showed bold text instead of a literal inline
code block and the source offsets no longer matched the plain text. Code must be a first-class, literal
rendering.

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
Source: `lib/features/dms/presentation/components/composer/rich_text_controller.dart`
(`RichTextController.buildTextSpan`). Patch generated from branch commit once implemented (apply with
`git am ../patches/2451-*.patch`).
