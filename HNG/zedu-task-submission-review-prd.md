# Zedu Task Submission & Review Engine

## Product Requirements Document (PRD)

**Product:** Zedu (zedu.chat)\
**Feature:** Task Submission & Review Engine\
**Proposal owner:** Team Neo\
**Document status:** Draft for implementation planning\
**Priority:** Sprint 1\
**Target delivery stated in approved proposal:** Merge within 5 days\
**Repositories reviewed:**\
- Frontend: https://github.com/zeduchat/zedu-fe\
- Backend: https://github.com/zeduchat/zedu-be

------------------------------------------------------------------------

## 1. Executive Summary

The Task Submission & Review Engine adds a structured task workflow to
Zedu. Interns can discover tasks, submit a URL with optional notes, and
see the current review status and mentor feedback. Authorized reviewers
can find submissions in a review queue, inspect the submitted
deliverable, and approve it or request a revision.

The feature moves task submission records out of scattered chat messages
and spreadsheets into a consistent in-app workflow. Sprint 1 is
deliberately limited to URL-based submissions, three statuses, review
actions, and inline feedback. File uploads, email notifications,
deadline enforcement, late penalties, submission version history, and
point grading are excluded from this release.

**Architecture constraint:** The existing Zedu frontend is a
Next.js/React/TypeScript application, while the existing backend is a Go
API using Gin, PostgreSQL, and GORM. This PRD therefore specifies
integration with the existing API and database conventions. It does not
assume a new Supabase backend or Supabase Row Level Security (RLS). The
final migration and authorization implementation must follow the
backend's current patterns.

## 2. Problem Statement

The approved Team Neo presentation identifies four problems:

1.  Task instructions and submission links can become lost in chat
    channels.
2.  Administrators and mentors must manually reconcile submissions in
    spreadsheets.
3.  Interns cannot easily see the status of their submissions or the
    feedback they need to act on.
4.  There is no unified record of task progress across cohorts.

The proposal cites 15--20% of deliverables as missed or untracked and
4--6 hours per week spent reconciling submissions. These figures are
proposal claims and have not been independently validated by the
repository review. They should be treated as baseline hypotheses until
measured.

## 3. Goals

### 3.1 Product goals

-   Give interns one place to discover available tasks and submit
    deliverable URLs.
-   Give interns a clear status for each submission: Pending, Approved,
    or Needs Revision.
-   Give authorized mentors and administrators one queue for reviewing
    submissions.
-   Require useful feedback when a reviewer requests a revision.
-   Scope task and submission access to the correct user and
    organization.
-   Establish a structured data foundation that can support later
    grading and analytics.

### 3.2 Sprint 1 success criteria

-   An eligible intern can find a task and submit a valid URL with
    optional notes.
-   An intern can see the latest submission status and reviewer
    feedback.
-   An authorized reviewer can filter the queue, inspect a submission,
    and approve it or request a revision.
-   A revision request cannot be saved without feedback.
-   Unauthorized users cannot read or modify other users' submissions or
    access tasks from another organization.
-   The feature builds on existing Zedu authentication, navigation, UI,
    API, and database conventions.
-   The proposed user-efficiency targets are measured in usability
    testing rather than presented as achieved facts.

### 3.3 Non-goals

Sprint 1 does not include: - File uploads or attachments. - Email or
push notifications for task events. - Automatic deadline enforcement or
late penalties. - Submission version history or a complete audit
timeline. - Point grading, score changes, or automated grading. -
Automated GitHub/Vercel/Google Docs content inspection. - Real-time
review updates unless existing infrastructure makes them trivial and
safe. - A new authentication system, Supabase integration, or a parallel
authorization layer.

## 4. Users and Permissions

The proposal names three user categories: interns, mentors, and admins.
The repository currently models organization membership and configurable
organization roles/permissions. It does not establish, from the files
reviewed, that the literal role names `intern` and `mentor` are standard
built-in backend roles.

The feature must map its product roles to Zedu's existing organization
roles and permissions. Do not grant access merely because the frontend
displays a role label.

### 4.1 Intern / submitter

An intern can: - View tasks available within their active organization
and any applicable track/cohort scope. - View their own submissions and
their statuses. - Create a submission for a task they are allowed to
access. - Update/resubmit their latest deliverable URL and notes when
resubmission is allowed. - Read feedback attached to their submission.

An intern cannot: - View another intern's private submission or notes. -
Set or alter review status, reviewer identity, or feedback. - Review
submissions unless separately authorized as a reviewer.

### 4.2 Mentor / reviewer

An authorized reviewer can: - View the review queue for the organization
and any assigned scope. - Filter the queue by supported status and
task. - Open a submission and inspect its URL, notes, submitter, task,
and current status. - Approve a submission. - Request a revision, with
feedback required. - See enough context to make a decision without
opening unrelated private data.

Whether mentors are limited to assigned cohorts/tracks or may review all
submissions in an organization is an open product decision. Sprint 1
must not silently assume organization-wide access if Zedu has a narrower
assignment model.

### 4.3 Organization administrator

An authorized administrator can use reviewer capabilities. Task
creation, editing, publishing, and deletion are not sufficiently
specified in the approved proposal and must be confirmed before being
added to Sprint 1. If the team expects admins to create tasks in this
release, add explicit acceptance criteria and UI requirements rather
than treating task management as implied.

### 4.4 Server-side enforcement

Every protected API action must: - Authenticate the request using the
existing backend authentication middleware and claims. - Resolve the
active organization from trusted authenticated/request context and
validate membership. - Check the caller's effective role/permissions for
the requested action. - Scope reads and writes to the authorized
organization and user/task relationship. - Reject client attempts to set
protected fields such as `status`, `reviewed_by`, or `org_id` during
submission creation/update. - Return consistent
unauthorized/forbidden/not-found responses according to existing API
conventions.

Frontend checks are for usability only and are not a security boundary.

## 5. Scope

### 5.1 Sprint 1: committed by the approved proposal

-   A Tasks entry in the primary left navigation.
-   Task list/cards showing track tag, points, and deadline.
-   URL-based submission with optional notes through a modal.
-   Submission status display with Pending, Approved, and Needs
    Revision.
-   Reviewer queue with filters.
-   Submission review drawer/panel showing the deliverable URL and
    notes.
-   Approve and request-revision actions.
-   Required feedback when requesting a revision.
-   Persistence for tasks and task submissions using two logical
    tables/entities.
-   Resubmission behavior that replaces the current URL and updates the
    submission timestamp while retaining earlier feedback as stated in
    the presentation.

### 5.2 Explicitly deferred to V2

-   File uploads.
-   Email notifications.
-   Deadline enforcement and late penalties.
-   Full submission version history.
-   Point grading.

### 5.3 Not yet confirmed

-   Task creation/edit/publish UI.
-   Task assignment to specific cohorts or individual users.
-   Whether a task can be submitted more than once after approval.
-   Whether interns can resubmit without a reviewer first requesting
    changes.
-   Reviewer assignment and cohort/track restrictions.
-   Whether tasks are visible before publication or after a deadline.
-   Whether a reviewer may revise a decision after approval.
-   Whether deleting a task is permitted after submissions exist.

These are open requirements, not assumed features.

## 6. User Journeys

### 6.1 Intern submits a task

1.  The intern signs in to Zedu and enters an organization workspace.
2.  The intern opens Tasks from the primary navigation.
3.  The task list shows task title, track tag, points, deadline, and a
    clear action to open/submit.
4.  The intern opens a task and reviews its description and submission
    requirements.
5.  The intern opens the submission modal.
6.  The intern enters a deliverable URL and optional notes.
7.  The client validates required fields and URL format, then submits to
    the backend.
8.  The backend authenticates the caller, checks organization/task
    access, validates input, and persists the submission.
9.  The UI confirms success and shows Pending status.
10. The intern can revisit the task to see the latest status and any
    feedback.

**Target from approved presentation:** under 30 seconds for submission.
This should be tested with representative users and should not include
sign-in or task discovery time unless the team explicitly defines it
that way.

### 6.2 Reviewer reviews a submission

1.  An authorized mentor/admin opens Tasks and switches to the review
    queue or a reviewer-specific view.
2.  The reviewer filters the queue by status and/or task.
3.  The reviewer opens a submission drawer/panel.
4.  The panel shows task details, submitter identity, submitted URL,
    notes, status, and existing feedback.
5.  The reviewer chooses Approve or Request Revision.
6.  If Request Revision is selected, feedback is required.
7.  The backend rechecks reviewer authorization and validates the
    requested transition.
8.  The backend persists status, feedback, reviewer identity, and review
    timestamp using the agreed data model.
9.  The queue and submission detail reflect the saved result.
10. The intern sees the updated status and feedback when viewing their
    submission.

**Target from approved presentation:** under 45 seconds per review. This
is a usability target, not a guaranteed outcome.

### 6.3 Intern resubmits after revision

1.  The intern opens a submission marked Needs Revision.
2.  The intern reads the feedback.
3.  The intern submits a replacement URL and optional updated notes.
4.  The backend updates the current submission record and timestamp
    according to the approved proposal.
5.  The status returns to Pending.
6.  Earlier feedback must remain available as required by the proposal.

**Data-model warning:** a single mutable `feedback` field cannot
reliably preserve earlier feedback while also storing new feedback. The
two-table constraint and the promise to keep earlier feedback are in
tension. The team must choose one of the following before
implementation: - Add a third review-history table (recommended if
preserving all feedback is a real requirement). - Store structured
feedback history in a single field, with explicit validation and
querying trade-offs. - Clarify that only the most recent feedback is
retained and revise the presentation's resubmission promise.

Do not claim both full feedback retention and a simple single feedback
field without defining how it works.

## 7. Functional Requirements

### FR-01: Tasks navigation

-   Add Tasks to the existing organization-aware primary sidebar.
-   The link must use the current organization route structure and
    preserve the active organization context.
-   The active state must be visible when the Tasks route is open.
-   The entry must follow existing responsive and sidebar behavior.
-   The task feature must not break existing Home, DMs, People, Files,
    Buzz, Notifications, or Settings navigation.

### FR-02: Task listing

-   Display tasks the current user is authorized to access.
-   Each task card/list item displays title, track tag, points, and
    deadline when present.
-   Selecting a task opens its detail/submission view.
-   Provide loading, empty, and error states.
-   Do not invent task visibility rules. Publication state, cohort
    assignment, and deadline visibility need confirmation.
-   A missing deadline must be represented clearly rather than
    fabricated.

### FR-03: Task details

-   Display title, description, track tag, points, and deadline.
-   Display the user's current submission and status, if one exists.
-   Display reviewer feedback associated with the current status.
-   Provide a submission action when the task is eligible for
    submission.
-   Clearly communicate unavailable or unauthorized tasks without
    leaking private task data.

### FR-04: Submission form

-   Require a deliverable URL.
-   Allow optional notes.
-   Accept valid HTTP/HTTPS URLs; reject malformed or unsupported
    schemes.
-   The proposal names GitHub, Vercel, and Google Docs links. Whether to
    enforce a domain allowlist is an open decision. Unless explicitly
    approved, validate safe URL syntax without blocking other legitimate
    HTTPS hosts.
-   Prevent duplicate submissions caused by repeated clicks while a
    request is in flight.
-   Show field-level validation and a recoverable error on failure.
-   Do not allow clients to choose submission status, reviewer,
    organization ID, or review timestamp.
-   On success, show confirmation and refresh the displayed submission
    state.

### FR-05: Submission status

The Sprint 1 statuses are: - `pending` --- awaiting review. - `approved`
--- accepted by an authorized reviewer. - `needs_revision` --- changes
requested by an authorized reviewer.

The UI may display human-readable labels "Pending", "Approved", and
"Needs Revision". The API and database must use one canonical
representation.

Status changes must be performed by the backend after authorization
checks. The frontend must never directly update the database.

### FR-06: Reviewer queue

-   Only authorized reviewers can access the queue.
-   Display enough information to triage submissions, including task,
    submitter, current status, and last update time.
-   Support filtering by status and task if task filtering is feasible
    with the current data model.
-   Provide loading, empty, and error states.
-   Default ordering should put the most recently updated submissions
    first unless the product owner approves another order.
-   Pagination or bounded results should be used if the queue can grow
    beyond a reasonable single response.

### FR-07: Review drawer/panel

-   Show task title and description context, submitter identity,
    deliverable URL, notes, current status, and current feedback.
-   Open the deliverable URL in a new browser tab/window with safe link
    attributes.
-   Provide Approve and Request Revision actions only to authorized
    reviewers.
-   Disable actions while a review request is being saved.
-   Prevent stale UI from overwriting a more recent review decision.
-   Show clear success and failure messages.

### FR-08: Approve

-   An authorized reviewer can approve a Pending or Needs Revision
    submission, subject to the agreed transition rules.
-   The backend sets status to `approved`, reviewer identity, and
    review/update timestamp.
-   The backend must not trust a reviewer ID supplied by the client.
-   Repeated approval requests must not create duplicate records or
    inconsistent state.

### FR-09: Request revision

-   An authorized reviewer can set status to `needs_revision`.
-   Feedback is mandatory and must contain non-whitespace text.
-   The backend validates feedback, status transition, and reviewer
    authorization.
-   The reviewer identity and review/update timestamp are recorded.
-   The feedback is returned to the intern when they view the
    submission.

### FR-10: Resubmission

-   The latest URL and notes can be replaced according to the agreed
    resubmission policy.
-   Resubmission updates the timestamp and sets the status back to
    `pending`.
-   Previous reviewer feedback must remain available if the approved
    proposal's retention promise stands.
-   The team must define whether resubmission is allowed after approval
    and whether it requires Needs Revision first.
-   The team must decide whether notes are replaced or appended.

### FR-11: Organization and user isolation

-   A user can access tasks only in organizations where they are a
    member and permitted to use the feature.
-   Interns can read only their own submissions.
-   Reviewers can read and review only submissions within their
    authorized organization and any narrower assignment scope.
-   Guessing IDs must not bypass access checks.
-   Tests must cover cross-organization IDs, another user's submission
    IDs, role escalation attempts, and direct API calls.

### FR-12: Task management

Task creation/editing/publishing was not clearly included in the
approved Sprint 1 commitment. Before implementation, the product owner
must decide: - Who creates tasks. - Required fields and validation. -
Whether tasks need draft/published states. - How tasks are assigned to
organizations, tracks, cohorts, or individuals. - Whether tasks can be
edited or deleted after submissions exist.

If task management is included in Sprint 1, it must receive separate
acceptance criteria and a defined UI flow.

## 8. Data Model Proposal

The presentation proposes two logical tables. The exact schema must be
reconciled with Zedu's PostgreSQL/GORM conventions and existing
migration strategy.

### 8.1 `tasks`

Proposed fields: - `id` --- primary identifier, using the backend's
established ID convention. - `org_id` --- organization foreign
key/identifier. - `track_tag` --- track label. - `title` --- required
task title. - `description` --- task instructions. - `points` ---
displayed point value; not a grading result. - `deadline` --- optional
deadline timestamp until the product confirms it is mandatory. -
`created_at` --- creation timestamp.

Potential fields requiring a decision: - `updated_at`. - `created_by`. -
publication/draft state. - cohort/track assignment identifiers rather
than a free-text tag. - deletion/archive behavior.

### 8.2 `task_submissions`

Proposed fields: - `id` --- primary identifier. - `task_id` --- task
foreign key. - `user_id` --- submitting user identifier. -
`deliverable_url` --- required URL. - `notes` --- optional submitter
notes. - `status` --- canonical enum/string with only the three Sprint 1
values. - `feedback` --- reviewer feedback, subject to the
feedback-retention decision. - `reviewed_by` --- reviewer identifier,
nullable before review. - `updated_at` --- timestamp for the latest
submission/review update.

Potential fields requiring a decision: - `created_at` or
`submitted_at`. - `reviewed_at` distinct from `updated_at`. - `org_id`
for explicit tenant scoping/query efficiency, or deriving organization
through the task relationship. - uniqueness rule for one current
submission per `(task_id, user_id)` versus allowing multiple submission
records. - feedback history storage. - concurrency/version field to
prevent stale review updates.

### 8.3 Relationships and constraints

-   One task can have many submissions.
-   The approved proposal implies a single current submission per intern
    per task because resubmission overwrites the latest link. If this is
    intended, enforce a unique constraint on `(task_id, user_id)`.
-   `task_id` must reference an existing task.
-   The submitting user must be an authorized member of the task's
    organization.
-   `status` must be restricted to the three allowed values.
-   Points must be non-negative if points are retained as a numeric
    value.
-   URLs must be validated at the API boundary.
-   Deletion behavior must not orphan submissions. Prefer a defined
    archive/restrict policy over silently cascading away submitted work.

### 8.4 Database and security architecture

The current backend README and startup code identify PostgreSQL/GORM and
a central migration runner. The feature should: - Add schema changes
through the backend's existing migration mechanism. - Use the existing
PostgreSQL connection and GORM models. - Follow existing Gin router,
middleware, service, and response patterns. - Enforce authorization in
backend handlers/services. - Use organization membership and
role/permission checks from existing backend models. - Avoid assuming
Supabase tables, Supabase client access, JWT verification inside Next.js
route handlers, or Postgres RLS policies are already part of this
feature's architecture.

The reviewed files do not establish that PostgreSQL RLS is currently
used. Whether database-level RLS is supported and expected must be
confirmed with backend maintainers. It must not replace the backend's
authorization checks.

## 9. API Requirements

The exact endpoint paths must be aligned with the current router
conventions before implementation. The following are logical operations,
not assertions that these routes already exist.

  -------------------------------------------------------------------------
  Operation               Method intent           Authorization
  ----------------------- ----------------------- -------------------------
  List visible tasks      GET                     Authenticated
                                                  organization member with
                                                  feature access

  Get task details        GET                     User authorized for that
                                                  task/organization

  Create task             POST, only if in Sprint Task-management
                          1                       permission

  Update task             PATCH/PUT, only if in   Task-management
                          Sprint 1                permission

  Create or resubmit      POST/PUT/PATCH, choose  Submitter owns submission
  submission              one convention          and task is accessible

  List own submissions    GET                     Authenticated submitter;
                                                  server scopes to current
                                                  user

  List review queue       GET                     Authorized reviewer;
                                                  organization/assignment
                                                  scope enforced

  Get submission detail   GET                     Owner or authorized
                                                  reviewer

  Approve submission      POST/PATCH              Authorized reviewer

  Request revision        POST/PATCH              Authorized reviewer;
                                                  feedback required
  -------------------------------------------------------------------------

### 9.1 API behavior

-   Use the existing authentication middleware and token/claims
    handling.
-   Validate path IDs, request bodies, URL format, feedback, and allowed
    status transitions.
-   Never trust `user_id`, `reviewed_by`, `org_id`, or status values
    supplied by the client without deriving/validating them server-side.
-   Use consistent status codes and error response format from existing
    Zedu endpoints.
-   Ensure the write is atomic where submission status and review
    metadata must change together.
-   Return enough normalized data for the UI without requiring unsafe
    client-side joins.
-   Avoid leaking whether another organization's private record exists;
    follow existing not-found/forbidden conventions.

## 10. Frontend Integration Requirements

Repository review found: - Next.js App Router with organization-prefixed
routes such as `/{orgSlug}/...`. - A primary sidebar at
`src/components/layout/sidebar/index.tsx`. - Shared application state
through `DataContext`/`GlobalState`. - An existing organization-aware
`AuthGuard`. - Existing API integration patterns that should be reused.

Implementation should: - Add a route under the existing organization
route group, consistent with current App Router conventions. - Add the
Tasks navigation item to the existing sidebar and active-route logic. -
Reuse existing UI primitives, modal/drawer patterns, loading states,
notifications, and API client conventions. - Use existing auth context
and token handling rather than introducing another session system. -
Keep server authorization authoritative. - Follow the repository's
formatting, lint, type-check, and build checks.

The precise route path, API client helper, component conventions, and
existing reusable drawer/modal components must be confirmed during
implementation from the current codebase. Do not duplicate existing
abstractions unnecessarily.

## 11. Error, Empty, and Edge States

The UI must handle: - No tasks available. - No submissions yet. - No
submissions match reviewer filters. - Loading task list, task details,
submission, or review queue. - Invalid URL. - Missing revision
feedback. - Expired/invalid authentication. - User lacks reviewer
permission. - Task or submission no longer exists. - Task belongs to
another organization. - Network/API failure. - Submission save
failure. - Review save failure. - Duplicate click or concurrent review
update. - A submission being updated while a reviewer has an old drawer
open. - Resubmission attempts that violate the agreed status policy.

Errors should be actionable and should not expose internal stack traces
or private record details.

## 12. Security and Privacy

-   Enforce all authorization server-side.
-   Use authenticated user identity from backend claims.
-   Validate organization membership on every relevant operation.
-   Prevent horizontal privilege escalation across users and
    organizations.
-   Restrict status transitions to authorized reviewer operations and
    the approved resubmission path.
-   Validate URL schemes and safely render links.
-   Do not render user-provided notes or feedback as trusted HTML.
-   Avoid logging authentication tokens or unnecessary submission
    contents.
-   Test direct API access, not only UI hiding.
-   Follow existing backend validation, error handling, and logging
    conventions.

## 13. Acceptance Criteria

### Task discovery

-   [ ] Tasks appears in the primary sidebar for eligible users.
-   [ ] The Tasks link preserves organization context and has a correct
    active state.
-   [ ] The task list displays title, track tag, points, and deadline
    where present.
-   [ ] Loading, empty, and error states are implemented.
-   [ ] A user cannot retrieve a task outside their authorized
    organization/scope.

### Submission

-   [ ] A user can submit a valid HTTPS/HTTP URL and optional notes.
-   [ ] Invalid URLs are rejected with a clear validation message.
-   [ ] A successful submission is persisted and appears as Pending.
-   [ ] The intern can view their own submission status and feedback.
-   [ ] The intern cannot read or update another user's submission.
-   [ ] Client-supplied status, reviewer, and organization values cannot
    grant privileges.
-   [ ] Duplicate clicks do not create duplicate submissions.

### Review

-   [ ] Only authorized reviewers can open the review queue and perform
    review actions.
-   [ ] The queue supports the agreed filters and presents useful
    submission context.
-   [ ] The drawer displays deliverable URL, notes, submitter, task,
    status, and feedback.
-   [ ] Approving a submission records the reviewer and review/update
    time.
-   [ ] Requesting a revision without non-empty feedback is rejected by
    both UI and API.
-   [ ] The intern sees the resulting status and feedback.
-   [ ] A user from another organization cannot review the submission by
    changing an ID in the request.

### Resubmission

-   [ ] Resubmission follows the agreed state-transition policy.
-   [ ] The current URL and notes are updated as specified.
-   [ ] Status returns to Pending after an allowed resubmission.
-   [ ] Earlier feedback is preserved if the approved retention
    requirement remains.
-   [ ] The uniqueness/versioning strategy is tested for concurrent
    requests.

### Quality

-   [ ] Backend unit/integration tests cover validation, authorization,
    status transitions, and organization isolation.
-   [ ] Frontend tests or manual QA cover main user journeys and failure
    states.
-   [ ] Frontend formatting, lint, type-check, and build checks pass.
-   [ ] Backend tests and relevant migration checks pass.
-   [ ] No unrelated navigation or authentication regressions are
    introduced.

## 14. Metrics and Evaluation

The approved deck states: - Under 30 seconds to submit. - Under 45
seconds to review. - 4.2× workflow speed. - Approximately 65% less
administrative time. - 0% buried submissions.

These are targets or claims from the presentation, not validated
outcomes. Sprint 1 should measure: - Median time to complete a
submission in usability tests. - Median time to review a submission in
usability tests. - Percentage of submissions with a persisted status and
feedback where required. - Number of submissions that cannot be found by
their owners/reviewers during QA. - Time administrators spend
reconciling submissions before and after rollout, using the same
measurement method. - Authorization and validation test pass rate.

Do not advertise 4.2× speed or 65% time savings as achieved until a
baseline and post-launch measurement support those claims.

## 15. Risks and Mitigations

  -----------------------------------------------------------------------
  Risk                    Impact                  Mitigation
  ----------------------- ----------------------- -----------------------
  Incorrect role mapping  Unauthorized review or  Map product roles to
                          blocked legitimate      existing organization
                          reviewers               permissions; validate
                                                  with backend
                                                  maintainers

  Cross-organization data High                    Server-side
  exposure                                        organization and
                                                  ownership checks;
                                                  integration tests using
                                                  different orgs

  Client-only access      High                    Enforce permissions in
  control                                         Go API
                                                  handlers/services

  Feedback retention      Medium/high             Decide history behavior
  conflicts with                                  before schema migration
  two-table design                                

  Resubmission overwrites Medium                  Confirm overwrite
  prior work                                      policy and explicitly
                                                  document its
                                                  limitations

  Undefined task          Medium/high             Decide organization,
  assignment rules                                track, and cohort
                                                  visibility before
                                                  implementation

  Unspecified task        Medium                  Confirm whether task
  creation flow                                   management is in Sprint
                                                  1

  Unsupported             High                    Use existing
  architecture                                    Go/GORM/PostgreSQL
  assumptions in slides                           architecture unless
                                                  maintainers approve a
                                                  change

  Unsupported impact      Medium                  Establish baseline and
  figures                                         measure actual results

  Deadline behavior       Medium                  Keep
  unclear                                         enforcement/penalties
                                                  out of Sprint 1 as
                                                  approved
  -----------------------------------------------------------------------

## 16. Open Questions Requiring Product Decisions

Resolve these before finalizing implementation tickets:

1.  **Who creates tasks?** Is task creation/editing/publishing part of
    Sprint 1, or are tasks seeded/managed elsewhere?
2.  **Who can see a task?** Everyone in an organization, only a track,
    only a cohort, or assigned users?
3.  **How are roles mapped?** Which existing Zedu organization
    permissions qualify a user as a task reviewer?
4.  **Reviewer scope:** Can a mentor review every submission in an
    organization, or only assigned cohorts/tracks?
5.  **Resubmission:** Is resubmission allowed only after Needs Revision?
    Can an Approved submission be replaced?
6.  **Feedback history:** Does "keep the earlier feedback" mean preserve
    every review message or only the latest previous feedback?
7.  **Two-table commitment:** May the schema add a review-history table
    if needed to preserve feedback correctly?
8.  **Task points:** Are points informational only in Sprint 1, with no
    score awarded or changed?
9.  **Deadline:** Should a task with a past deadline remain visible and
    submittable? Enforcement is deferred, but display behavior still
    needs a decision.
10. **URL policy:** Are only GitHub, Vercel, and Google Docs URLs
    allowed, or is any valid HTTP/HTTPS URL accepted?
11. **Deletion/archive:** What happens to a task after submissions
    exist?
12. **Notifications:** Since notifications are deferred, is in-app
    status refresh sufficient for Sprint 1?
13. **Review transitions:** Can reviewers change Approved back to Needs
    Revision or vice versa?
14. **Organization source:** Confirm the canonical organization ID
    source for task authorization in the existing API request context.

## 17. Repository Findings and Implementation Notes

The following findings are based on files reviewed in the public
repositories; they should be rechecked against the target branch before
implementation.

### Frontend

-   Repository: `zeduchat/zedu-fe`.
-   The frontend PRD describes Zedu as an organization-aware
    collaboration and learning workspace.
-   `package.json` identifies Next.js 16.3.3, React 19.2.4, TypeScript,
    and pnpm 10.27.0.
-   `src/components/layout/sidebar/index.tsx` contains the existing
    primary navigation, including Home, DMs, People, Files, Buzz,
    Notifications, and Settings.
-   The sidebar reads `orgSlug` and uses organization-prefixed paths.
-   `src/app/(client)/[org]/_components/auth/auth-guard.tsx` is an
    existing authentication guard.
-   `src/store/GlobalState.tsx` and `DataContext` provide shared
    application state.
-   The repository's own PRD is a current-product document; this feature
    PRD is an additive feature specification, not a replacement for it.

### Backend

-   Repository: `zeduchat/zedu-be`, reviewed on the repository's
    `staging` branch where referenced files were returned.
-   The README describes a Go API using PostgreSQL and GORM, Redis, and
    other services.
-   `main.go` initializes the PostgreSQL connection and invokes the
    backend migration runner when migrations are enabled.
-   `internal/models/seed/org_roles.go` defines built-in organization
    roles including Owner, Administrator, Guest, User, Manager, Project
    Lead, and Bot, with permissions.
-   `services/organisation/org_roles.go` uses authenticated user claims,
    organization lookup, and permission checks for role-management
    operations.
-   `internal/models/orgUserMgt.go` and related services represent
    organization membership/role assignment.
-   These findings support reusing existing auth, membership,
    permission, migration, and API patterns. They do not prove that a
    dedicated task feature, Supabase, or PostgreSQL RLS is already
    implemented.

### Source links

-   Frontend repository: https://github.com/zeduchat/zedu-fe
-   Frontend current-product PRD:
    https://github.com/zeduchat/zedu-fe/blob/main/PRD.md
-   Frontend sidebar:
    https://github.com/zeduchat/zedu-fe/blob/main/src/components/layout/sidebar/index.tsx
-   Frontend package metadata:
    https://github.com/zeduchat/zedu-fe/blob/main/package.json
-   Backend repository: https://github.com/zeduchat/zedu-be
-   Backend README:
    https://github.com/zeduchat/zedu-be/blob/staging/README.md
-   Backend entry point:
    https://github.com/zeduchat/zedu-be/blob/staging/main.go
-   Backend role seeding:
    https://github.com/zeduchat/zedu-be/blob/staging/internal/models/seed/org_roles.go
-   Backend organization role service:
    https://github.com/zeduchat/zedu-be/blob/staging/services/organisation/org_roles.go

------------------------------------------------------------------------

**PRD status:** Ready for product clarification and technical
refinement. The scope and primary journeys reflect the approved
presentation; the open questions above must be resolved before the PRD
is treated as a final implementation contract.
