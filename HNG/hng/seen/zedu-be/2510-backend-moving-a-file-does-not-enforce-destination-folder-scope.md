# 2510-backend-moving-a-file-does-not-enforce-destination-folder-scope

Backend: moving a file did not enforce destination-folder scope. `PUT /files/:id/move` accepted any folder
UUID and saved the file into it, without proving the folder belonged to the caller or to the caller's
organisation.

## Type of Change
<!-- Check the type(s) that apply to this PR -->
- [x] **fix**: A bug fix
- [ ] **feat**: A new feature
- [ ] **docs**: Documentation only changes
- [ ] **style**: Changes that do not affect the meaning of the code (white-space, formatting, etc)
- [ ] **refactor**: A code change that neither fixes a bug nor adds a feature
- [ ] **perf**: A code change that improves performance
- [ ] **test**: Add missing tests or correcting existing tests
- [ ] **build**: Changes that affect the build system or external dependencies
- [ ] **ci**: Changes to CI configuration files and scripts
- [ ] **chore**: Other changes that don't modify src or test files
- [ ] **revert**: Reverts a previous commit

## Description
<!-- Provide a clear and concise description of what this PR does -->
`MoveFile` now resolves the destination folder with `id = ? AND organisation_id = ? AND user_id = ?`, using
the caller's organisation and user from the authenticated claims. A folder that does not resolve returns the
new `ErrFolderNotFound` sentinel instead of saving the file, and the handler maps it to a controlled
`404 Folder not found` rather than a `500`.

## Related Issue
<!-- Link to the issue this PR addresses (if applicable) -->
Closes #2510

## Motivation and Context
<!-- Why is this change required? What problem does it solve? -->
`services/fileManagement/fileManagement.go` `MoveFile` loaded the file, set `FolderID` on it and saved,
without ever querying the folder table. The handler does check `CheckFileEditPermission` on the file itself
(owner, file-delete role, or an active edit share), so a caller cannot move a file they have no edit right to.
The unchecked half was the destination: any UUID could be written into `files.folder_id`, including a folder
belonging to another user or to another organisation, and nothing validated that the folder even exists.

Validating the folder against `(organisation_id, user_id)` closes that path. Folders are per-user and
per-organisation (`models.Folder`), so requiring both matches the ownership model the rest of the file feature
already uses.

Reference: services/fileManagement/fileManagement.go `MoveFile`, pkg/controller/fileManagement/fileManagement.go
`MoveFile`, services/fileManagement/sharing.go (error sentinels).

Deliberately excluded from this patch: the handler still rejects an empty `folder_id` with `400` via
`IsValidUUID`, so "move to root" remains unimplemented, and file-org scoping of the *source* file is unchanged
because the edit-permission check already gates it. Both are separate behaviours, not part of this defect.

## How Has This Been Tested?
<!-- Describe the tests you ran to verify your changes -->
Not run: this host has no Go toolchain (`go` and `gofmt` are not on PATH, the Docker daemon is not running, so
the `golang:1.24` image used earlier is unavailable). Verified by source inspection only: `MoveFile` has one
caller, which was updated, and `errors`, `fmt`, `gorm` and `models` were already imported in both edited files.

- [ ] Manual testing
- [ ] Unit tests
- [ ] Integration tests
- [ ] End-to-end tests

**Testing Environment:**
- Go version: not available locally (no Go toolchain on host)
- Database: not available (live Postgres/Redis suite not runnable)
- OS: Windows

Planned coverage once a toolchain is available: moving into the caller's own folder in the same organisation
succeeds; a folder UUID from another organisation returns `404`; another user's folder in the same
organisation returns `404`; a random UUID returns `404`.

## Screenshots (if appropriate)
<!-- Add screenshots, Postman results, or other visual evidence here -->

## Checklist
<!-- Check all that apply -->
- [x] My code follows the code style of this project
- [x] I have performed a self-review of my own code
- [x] I have commented my code, particularly in hard-to-understand areas
- [ ] I have made corresponding changes to the documentation
- [x] My changes generate no new warnings
- [ ] I have added tests that prove my fix is effective or that my feature works
- [ ] New and existing unit tests pass locally with my changes
- [ ] Any dependent changes have been merged and published

## Breaking Changes
<!-- Does this PR introduce any breaking changes? If yes, describe them -->
- [x] Yes, this PR introduces breaking changes
- [ ] No breaking changes

**If yes, describe the breaking changes:**
A move whose `folder_id` does not belong to the caller in their current organisation now returns `404`
instead of succeeding. Clients that relied on writing a file into a shared or foreign folder will be rejected;
no legitimate move within the caller's own folders changes.

## Additional Notes
<!-- Any additional information that reviewers should know -->
Source: zeduchat/zedu-be staging aa21e2fa, services/fileManagement/fileManagement.go `MoveFile` and
pkg/controller/fileManagement/fileManagement.go `MoveFile`. The issue also reported missing owner/organisation
checks on the *file*; that part is already enforced by `CheckFileEditPermission` before the service is called
in the current handler, so only the destination-folder scope changed. Patch:
`../patches/2510-fix-2510-require-the-destination-folder-to-belong-to.patch`.
