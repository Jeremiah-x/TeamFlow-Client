# TeamFlow Frontend Product & Engineering Specification

**Product:** TeamFlow\
**Frontend:** React, Next.js App Router, TypeScript\
**Backend:** TeamFlow Go REST API\
**API contract source:** `openapi.yaml` supplied with this project\
**Design direction:** Light, polished project-management SaaS inspired
by ClickUp\
**Brand colors:** `#0091FF` (primary blue), `#113264` (navy)\
**Document purpose:** Product flow, UX requirements, frontend
architecture, API integration contract, and implementation plan

------------------------------------------------------------------------

## 1. Executive summary

TeamFlow is a multi-tenant project and task management application. A
user creates an account, signs in, creates or joins an organization, and
works within that organization to manage projects, tasks, members,
invitations, comments, and activity.

The frontend must be a complete application rather than a static
dashboard mockup. It should consume the existing Go API wherever an
endpoint is documented. Where a useful visual feature does not yet have
a backend endpoint---most notably dashboard aggregations---the UI should
still be designed and implemented with clearly isolated mock data. Mock
data must never be mixed silently with live data or presented as
authoritative production information.

The implementation must prioritize: - A clear onboarding journey from
registration to a working organization. - Strong organization context
and tenant isolation. - Efficient project and task workflows. -
Collaboration through member management, invitations, comments, and
activity. - Consistent handling of permissions, loading, empty, error,
and destructive states. - A maintainable feature-based Next.js
architecture. - A visual system that consistently uses TeamFlow's blue
and navy identity.

### Product principles

1.  **The API is authoritative.** Client-side validation and
    permission-based UI improve usability but never replace backend
    validation or authorization.
2.  **Organization context is explicit.** Projects, tasks, comments,
    members, and activities are always displayed in the context of the
    active organization.
3.  **Useful UI should not wait for every backend enhancement.**
    Dashboard metric cards and charts may initially use clearly labelled
    demo data behind a mock-data adapter.
4.  **Live and mock data must be distinguishable.** Never combine a live
    task count with a fabricated completed-task count and imply that
    both are real.
5.  **Build incrementally.** Implement and verify one product journey at
    a time instead of generating the entire application in one pass.

------------------------------------------------------------------------

## 2. Scope and feature status

The supplied OpenAPI document describes considerably more than project
and task CRUD. The frontend should include the following feature
surfaces.

  -------------------------------------------------------------------------------
  Feature                         API status in supplied  Frontend requirement
                                  OpenAPI                 
  ------------------------------- ----------------------- -----------------------
  Register                        Available               Build and connect

  Login                           Available               Build and connect

  Refresh token                   Available               Build and connect

  Logout                          Available               Build and connect

  View profile                    Available               Build and connect

  Update profile                  Available               Build and connect

  Change password                 Available               Build and connect

  Create/list/get/update/delete   Available               Build and connect
  organizations                                           

  List/get/remove organization    Available               Build and connect
  members                                                 

  Update member role              Available               Build and connect

  Create/list/revoke invitations  Available               Build and connect

  Accept invitation               Available               Build and connect

  Project CRUD                    Available               Build and connect

  Task CRUD and filters           Available               Build and connect

  Dedicated task                  Available               Build and connect
  status/priority/assignee                                
  updates                                                 

  Task comments                   Available               Build and connect

  Organization/project/task       Available               Build and connect
  activity feeds                                          

  Dashboard metric aggregation    Not present in supplied Build UI with isolated
                                  OpenAPI                 mock data; later
                                                          replace with API

  Dashboard project-progress      Not present as a        Use clearly labelled
  aggregation                     dedicated endpoint      demo data initially, or
                                                          derive only where safe

  Cross-project "My Tasks" query  Not present as a        Include designed
                                  dedicated endpoint      surface; initially demo
                                                          data or aggregate only
                                                          a bounded set of
                                                          project task queries

  Global search across all        Not present             Include search UI;
  projects/tasks                                          initially search
                                                          currently loaded data
                                                          only or show a designed
                                                          "not yet available"
                                                          state

  Notifications/in-app            Not present             Include a visual entry
  notification inbox                                      point only if desired;
                                                          mark as coming soon and
                                                          do not fabricate
                                                          notifications

  Real-time updates/presence      Not present             Out of scope for
                                                          initial implementation
  -------------------------------------------------------------------------------

**Important:** "Available" means the operation is documented in the
supplied OpenAPI contract. Before wiring a feature, confirm that the
running Go server registers the same route and method and that the
handler response matches the schema.

------------------------------------------------------------------------

## 3. API contract reconciliation required before implementation

The supplied OpenAPI file documents the task update operation as:

`PUT /organizations/{organization_id}/projects/{project_id}/tasks/{task_id}`

However, the latest `router.go` shared during development registers the
general task update handler using `PATCH`. The frontend must not guess
which is correct.

**Required action:** Align the OpenAPI document and the actual router.
Since the handler uses optional-field semantics (omitted fields remain
unchanged and explicit `null` clears nullable fields), `PATCH` is the
more accurate HTTP method. Update the OpenAPI operation to `patch` if
the router remains `PATCH`, then regenerate/validate the API client
types. Do not ship a frontend that calls `PUT` while the server only
registers `PATCH`.

The OpenAPI contract uses Bearer JWT authentication. Login and refresh
return both access and refresh tokens. It does not define an
HttpOnly-cookie response. The frontend therefore needs an explicit
session architecture decision (see Section 8); do not assume cookies are
already set by the Go API.

The API server listed in the contract is `http://localhost:8080`.
Production and preview environments must use environment-specific base
URLs.

------------------------------------------------------------------------

## 4. Technology stack

Use the following stack unless the repository already contains an
equivalent established choice.

  Concern                       Technology
  ----------------------------- -----------------------------------------------------------
  Framework                     Next.js App Router
  UI library                    React
  Language                      TypeScript with strict mode
  Styling                       Tailwind CSS
  Accessible primitives         shadcn/ui / Radix UI
  Icons                         Lucide React
  Forms                         React Hook Form
  Schema validation             Zod
  Server state                  TanStack Query
  Client-only transient state   React state/context
  Tables                        TanStack Table where advanced sorting/selection is needed
  Charts                        Recharts
  Dates                         date-fns
  API client                    Typed `fetch` wrapper or generated OpenAPI client
  Unit/component tests          Vitest + React Testing Library
  E2E tests                     Playwright
  Lint/format                   ESLint + Prettier

Do not introduce Redux by default. API-backed data belongs in TanStack
Query. Use local state for open dialogs, active tabs, unsaved form
values, temporary filters, and other ephemeral UI state.

### Next.js conventions

-   Use App Router route groups for public and authenticated layouts.
-   Use Server Components for static shell/layout and server-only work
    where it provides a clear benefit.
-   Use Client Components for interactive forms, filters, dialogs,
    tables, menus, charts, and TanStack Query consumers.
-   Keep API calls inside feature hooks/API modules, not in presentation
    components.
-   Avoid duplicating server state in global React context.
-   Do not put secrets in `NEXT_PUBLIC_` variables.
-   Use `loading.tsx`, `error.tsx`, and `not-found.tsx` where
    appropriate.

------------------------------------------------------------------------

## 5. Visual design system

The interface should feel like a modern, premium productivity SaaS:
structured and information-rich, but not visually crowded. Use ClickUp
as broad interaction-density inspiration, not as a pixel-for-pixel copy.

### 5.1 Color tokens

  -----------------------------------------------------------------------
  Token                   Value                   Usage
  ----------------------- ----------------------- -----------------------
  Brand primary           `#0091FF`               Primary buttons, links,
                                                  active states, focus
                                                  accents

  Brand navy              `#113264`               Sidebar, major
                                                  headings, strong text

  App background          `#F5F8FC`               Main workspace canvas

  Surface                 `#FFFFFF`               Cards, panels, dialogs,
                                                  dropdowns

  Border                  `#E4EAF2`               Dividers, outlines,
                                                  card borders

  Main text               `#20334D`               Body copy

  Secondary text          `#718096`               Metadata and supporting
                                                  labels

  Subtle blue             `#EAF5FF`               Selected rows, active
                                                  navigation backgrounds

  Success                 `#16A36A`               Completed/success
                                                  states

  Warning                 `#E99A24`               Due-soon/warning states

  Danger                  `#D9485F`               Destructive/error
                                                  states

  Purple                  `#8B5CF6`               Optional chart category
                                                  accent
  -----------------------------------------------------------------------

Do not use blue for every status. Status and priority must be visually
distinct and consistently mapped. Always include text labels or
accessible names; color alone must not communicate meaning.

### 5.2 Typography

Use Geist or Inter.

-   Page heading: 26--32px, semibold.
-   Section heading: 18--22px, semibold.
-   Metric value: 28--36px, bold.
-   Body: 14--16px.
-   Metadata: 12--13px.
-   Button labels: 14px, medium/semibold.

### 5.3 Layout and shell

Desktop: - Sidebar width approximately 232--248px. - Top header
approximately 64--72px. - Main content padding 24--32px. - Use a
consistent 8px spacing scale. - Cards have white surfaces, subtle
borders, 10--14px radius, and restrained shadows.

Responsive: - Desktop: persistent sidebar. - Tablet: collapsible
sidebar. - Mobile: navigation drawer; stacked cards; task rows become
compact cards or a carefully designed horizontally scrollable table. -
Dialogs and forms must fit narrow screens and keep primary actions
reachable.

### 5.4 Motion and interaction

-   Use short 150--200ms transitions for hover, menu, and state changes.
-   Avoid excessive animation and parallax.
-   Respect `prefers-reduced-motion`.
-   Provide clear hover, focus-visible, pressed, disabled, and loading
    states.
-   Use skeletons that resemble the loaded component, not a full-screen
    spinner for every request.

------------------------------------------------------------------------

## 6. Information architecture and routes

### 6.1 Public routes

  -----------------------------------------------------------------------
  Route                               Purpose
  ----------------------------------- -----------------------------------
  `/`                                 Landing page or redirect based on
                                      session

  `/login`                            Sign in

  `/register`                         Create account

  `/invite/accept`                    Accept invitation using a token

  `/forgot-password`                  Future route only; no
                                      password-reset endpoint is
                                      documented

  `/reset-password`                   Future route only; no
                                      password-reset endpoint is
                                      documented
  -----------------------------------------------------------------------

Do not show a functional forgot/reset-password form until a
corresponding backend flow exists. A "Forgot password?" link may be
omitted or marked as unavailable; do not imply it works.

### 6.2 Authenticated routes

  --------------------------------------------------------------------------------
  Route                                        Screen
  -------------------------------------------- -----------------------------------
  `/app`                                       Organization dashboard

  `/app/projects`                              Project directory

  `/app/projects/new`                          Create project page or modal route

  `/app/projects/[projectId]`                  Project overview and task workspace

  `/app/projects/[projectId]/tasks/[taskId]`   Task detail

  `/app/tasks`                                 Cross-project task center; initial
                                               aggregate may be mock

  `/app/activity`                              Organization activity feed

  `/app/members`                               Organization member directory

  `/app/invitations`                           Invitation management

  `/app/settings/profile`                      Personal profile settings

  `/app/settings/security`                     Password/security settings

  `/app/settings/organization`                 Organization settings

  `/app/settings`                              Settings landing/redirect
  --------------------------------------------------------------------------------

Every authenticated route must have an active organization context
except personal profile/security settings. If the user has multiple
organizations, the active organization must be visible in the shell.

### 6.3 Global application shell

**Sidebar** - TeamFlow logo and wordmark. - Organization switcher. -
Dashboard. - Projects. - Tasks. - Activity. - Members. - Invitations
(admin-oriented; visibility can be role-aware). - Settings. -
Collapse/expand control. - User profile section at bottom.

**Top header** - Breadcrumb or page title context. - Global search input
(initially limited; see Section 15). - Quick-create menu (project/task
depending context and permission). - Notifications icon marked "Coming
soon" if no notification API exists. - Help/shortcut entry only if
implemented. - User menu with profile, settings, and logout.

The shell must not render an arbitrary organization name or stale
workspace data before the active organization has been resolved.

------------------------------------------------------------------------

## 7. End-to-end user journey

### 7.1 Entry and session resolution

1.  User opens TeamFlow.
2.  Resolve whether an access token/session is available.
3.  If unauthenticated, show the public landing page or redirect to
    `/login`.
4.  If authenticated, validate/refresh the session according to the
    refresh-token flow.
5.  Fetch `GET /profile`.
6.  Fetch `GET /organizations`.
7.  If there are no organizations, show onboarding.
8.  If one organization exists, select it automatically.
9.  If multiple organizations exist, select the last active organization
    only if it is still in the returned membership list; otherwise show
    the organization switcher.
10. Fetch organization details and load `/app`.

Never trust a persisted organization ID without checking that it still
appears in the user's organizations response.

### 7.2 Registration

Screen fields: - Full name. - Email. - Password. - Confirm password
(frontend-only confirmation). - Terms acceptance only if product/legal
requirements require it.

API: `POST /auth/register`

Request:

``` json
{
  "email": "person@example.com",
  "password": "minimum-eight-characters",
  "full_name": "Person Name"
}
```

Flow: 1. Validate full name, email, and password. 2. Confirm password
matches. 3. Submit to the API. 4. Handle `201` by showing success and
navigating to login (registration response does not include tokens). 5.
Handle `400` with field/form feedback. 6. Handle `409` with a message
that the email is already registered. 7. Do not automatically sign in
unless the backend contract changes to return a session. 8. Preserve
non-sensitive form values on recoverable failure; never retain the
password after a successful submission.

### 7.3 Login

Screen fields: - Email. - Password. - Show/hide password toggle. -
Remember-me control only if the session persistence policy supports it;
otherwise do not show it.

API: `POST /auth/login`

Request:

``` json
{
  "email": "person@example.com",
  "password": "..."
}
```

Response:

``` json
{
  "access_token": "...",
  "refresh_token": "...",
  "token_type": "Bearer",
  "expires_in": 900
}
```

Flow: 1. Validate email/password presence. 2. Submit credentials. 3. On
`401`, show a generic "Email or password is incorrect" message. 4. On
success, store session according to Section 8. 5. Fetch profile and
organizations. 6. Route to onboarding, organization selector, or
dashboard. 7. Do not reveal whether an email exists.

### 7.4 Organization onboarding

The organization API is available, so onboarding must be functional.

If `GET /organizations` returns an empty array, show a
welcome/onboarding page:

-   Heading: "Create your workspace".
-   Short explanation of what a workspace represents.
-   Organization name.
-   Organization slug.
-   Slug preview/normalization helper.
-   Primary action: "Create workspace".
-   Secondary action: "I have an invitation".

Create API: `POST /organizations`

Request:

``` json
{
  "name": "Acme Studio",
  "slug": "acme-studio"
}
```

The creator becomes an admin. After `201`, select the returned
organization and navigate to dashboard.

Slug UX: - Lowercase letters, digits, and hyphens. - No leading/trailing
hyphen. - Convert spaces to hyphens as a convenience, but let the user
review the final slug. - Handle `409` slug conflict inline and suggest
an available variation without pretending availability has been
verified.

If the user has organizations, provide a workspace switcher and a
"Create workspace" action.

### 7.5 Accepting an invitation

Invitation acceptance is a separate public/authenticated transition.

1.  User opens `/invite/accept?token=...`.
2.  If not authenticated, preserve the invitation token through
    login/register redirect.
3.  After authentication, submit: `POST /invitations/accept` with
    `{ "token": "..." }`.
4.  On success, refresh `GET /organizations`.
5.  Select the new organization and navigate to its dashboard.
6.  Handle invalid/expired token (`400`), email mismatch (`403`),
    missing invitation (`404`), and already
    accepted/revoked/already-member conflict (`409`) with actionable
    messages.
7.  Do not display or log invitation tokens after acceptance.

### 7.6 Dashboard

The dashboard is the first screen after workspace selection. It should
retain the visual design already established: navy sidebar, blue
actions, white cards, soft background.

**Dashboard header** - "Good morning/afternoon/evening" or a neutral
"Overview". - User's first name if profile data is available. - Active
organization name. - Date range selector for the dashboard only if the
metrics implementation supports it. - "New project" primary action. -
Quick-create task action when a project context is selected.

**Metric cards** 1. Total projects. 2. Total tasks. 3. In progress. 4.
Completed.

**Project progress** - A chart or progress list showing the most
active/recent projects. - Project name, task completion ratio, progress
bar. - Clicking a project opens its detail page.

**My tasks** - Tasks assigned to the current user. - Status, priority,
project, due date. - Quick status update. - "View all tasks" navigation.

**Recent activity** - Actor, action, entity, timestamp. - Clicking a
task/project activity navigates to the corresponding resource where
possible.

**Upcoming deadlines** - Tasks due soon, ordered by due date. - Overdue
tasks clearly marked.

#### Dashboard data availability

The OpenAPI document includes project/task lists and activity feeds, but
no dedicated dashboard aggregation endpoint and no cross-project
task-list endpoint.

Build the complete dashboard layout now. Implement a
`DashboardDataProvider`/repository abstraction with two modes:

-   `live`: uses real endpoints where the data can be retrieved
    reliably.
-   `demo`: uses deterministic mock fixtures for metrics, progress
    charts, "My tasks", and upcoming deadlines where a safe live
    aggregate is unavailable.

Display a small but visible "Demo data" label on every mock-backed
widget. Do not label the whole dashboard as live if some widgets are
mocked. Do not blend demo metrics into real API results.

Recommended future endpoint:
`GET /organizations/{organization_id}/dashboard?range=30d`

Suggested response:

``` json
{
  "metrics": {
    "total_projects": 8,
    "total_tasks": 64,
    "todo_tasks": 12,
    "in_progress_tasks": 18,
    "in_review_tasks": 9,
    "completed_tasks": 21,
    "overdue_tasks": 4
  },
  "task_status_breakdown": [],
  "project_progress": [],
  "my_tasks": [],
  "upcoming_deadlines": [],
  "recent_activity": []
}
```

This is a proposed future contract, not an existing endpoint. Keep mock
fixtures in `features/dashboard/mocks/`; never embed fake values
directly in UI components.

### 7.7 Projects directory

Route: `/app/projects`

Display: - Page title and description. - Search input. - Grid/list
toggle. - Sort control only for supported client-side sorting or future
API sorting. - "New project" button, visible/enabled based on
permissions. - Project cards with name, description, created/updated
date. - Task count/progress only if derived from valid data or marked as
demo.

API: - `GET /organizations/{organization_id}/projects` -
`POST /organizations/{organization_id}/projects` -
`GET /organizations/{organization_id}/projects/{project_id}` -
`PUT /organizations/{organization_id}/projects/{project_id}` -
`DELETE /organizations/{organization_id}/projects/{project_id}`

Create project fields: - Name (required). - Description (optional).

Update project fields: - Name (required). - Description (per schema;
confirm whether empty string clears it).

Project update uses `PUT` according to OpenAPI and should remain `PUT`
unless the backend contract is changed.

Delete behavior: - Confirm deletion. - Explicitly warn that deleting a
project also deletes its tasks because the database relationship
cascades. - On `204`, navigate to project directory and invalidate
project/dashboard queries.

### 7.8 Project workspace

Route: `/app/projects/[projectId]`

Header: - Breadcrumb: Workspace / Projects / Project. - Project name and
description. - Edit project action. - Delete project action for
permitted users. - Task creation button.

Tabs: - Overview. - Tasks. - Activity.

Overview: - Project description. - Project task summary/progress (live
only if reliably calculated; otherwise demo-labelled). - Recent project
activity from the project activity endpoint.

Tasks: - Task table/list. - Search. - Status filter. - Priority
filter. - Assignee filter. - Pagination. - New task action.

Activity: - Project activity endpoint. - Chronological activity list
with pagination.

### 7.9 Task management

The task entity supports: - `todo` - `in_progress` - `in_review` -
`completed` - `cancelled`

Priority: - `low` - `medium` - `high` - `urgent`

Task fields: - Title. - Description. - Status. - Priority. - Assignee
(nullable). - Due date (nullable). - Created/updated timestamps.

#### Task list

Desktop columns: - Task title. - Status. - Priority. - Assignee. - Due
date. - Updated date. - Actions.

Mobile: - Task cards with title and status first. - Priority and due
date as compact metadata. - Assignee avatar/name where available.

Filters supported by the API: - `status` - `priority` - `assignee_id` -
`search` - `limit` (1--100; default 20) - `offset` (minimum 0)

Use the exact query names above. Reset offset to zero whenever
filters/search change. Debounce search by approximately 250--350ms. Keep
filter state in URL query parameters so refresh/back/forward navigation
preserves the view.

Task list response is wrapped:

``` json
{
  "data": [],
  "pagination": {
    "limit": 20,
    "offset": 0,
    "total": 0
  }
}
```

#### Create task

API: `POST /organizations/{organization_id}/projects/{project_id}/tasks`

Fields: - Title (required, max 255). - Description (optional). - Status
(default `todo`). - Priority (default `medium`). - Assignee ID
(optional, nullable). - Due date (optional, nullable; send ISO
date-time).

Load assignee options from
`GET /organizations/{organization_id}/members`. Do not hardcode users.

#### Task details

Route: `/app/projects/[projectId]/tasks/[taskId]`

Show: - Task title and description. - Status and priority controls. -
Assignee selector. - Due date. - Parent project link. - Created/updated
timestamps. - Comments. - Task activity.

Prefer a right-side detail drawer opened from the task list, with a URL
that can be copied/reloaded. On mobile, use a full-screen detail view.

#### Update task semantics and API discrepancy

The OpenAPI file currently says the general task update method is `PUT`,
but the latest shared router uses `PATCH`. Align the contract first. The
frontend form must preserve partial-update semantics:

-   Omitted property = unchanged.
-   Provided value = update.
-   Explicit `null` = clear nullable field where allowed.

The nullable fields documented for general task update are
`description`, `assignee_id`, and `due_date`. Do not send `null` for
title/status/priority.

Dedicated update endpoints: - `PATCH .../{task_id}/status` with
`{ "status": "in_progress" }` - `PATCH .../{task_id}/priority` with
`{ "priority": "high" }` - `PATCH .../{task_id}/assignee` with
`{ "assignee_id": "uuid-or-null" }`

Use dedicated endpoints for inline quick changes. Use the general
partial-update endpoint for multi-field edit forms after its method is
aligned.

#### Delete task

-   Show confirmation dialog.
-   On success (`204`), close detail drawer and invalidate task list,
    project, and dashboard queries.
-   If task is not found, show a safe not-found message.

### 7.10 Cross-project task center

Route: `/app/tasks`

This is a valuable application surface and should be included in the
design. It should show tasks across projects, with views such as: -
Assigned to me. - All tasks. - Overdue. - Due soon. - Completed.

However, the supplied API only exposes task listing nested under one
project. It does not provide a cross-project task query or "assigned to
me" endpoint.

Initial implementation: - Build the full page UI and filter controls. -
Use deterministic demo fixtures, clearly marked "Demo data", for the
global task center if there is no safe bounded live aggregation. -
Optionally offer a project selector and fetch that project's tasks
through the real endpoint; label the scope clearly. - Do not issue an
unbounded fan-out of task requests across every project as a substitute
for a proper endpoint.

Recommended future endpoint:
`GET /organizations/{organization_id}/tasks?assignee_id=...&status=...&priority=...&search=...&due_before=...&limit=...&offset=...`

### 7.11 Comments

Comments are available in the OpenAPI contract and should be part of the
task detail experience.

Endpoints: -
`GET /organizations/{organization_id}/projects/{project_id}/tasks/{task_id}/comments?limit=20&offset=0` -
`POST /organizations/{organization_id}/projects/{project_id}/tasks/{task_id}/comments` -
`PUT /organizations/{organization_id}/projects/{project_id}/tasks/{task_id}/comments/{comment_id}` -
`DELETE /organizations/{organization_id}/projects/{project_id}/tasks/{task_id}/comments/{comment_id}`

Comment fields: - ID. - Organization ID. - Task ID. - User ID. - Author
name. - Content. - Created/updated timestamps.

UI: - Comment composer at the bottom or top of the comments panel. -
Chronological comment list. - Author and timestamp. - Edit/delete
actions only when allowed by the backend (author or admin). -
Pagination/load-more. - Empty state: "No comments yet. Start the
conversation."

Do not assume markdown or rich-text support unless the API explicitly
supports it. Use plain text with safe rendering. After
create/edit/delete, invalidate comments and relevant activity queries.

### 7.12 Activity feeds

Activity endpoints are available:

-   Organization: `GET /organizations/{organization_id}/activities`
-   Project:
    `GET /organizations/{organization_id}/projects/{project_id}/activities`
-   Task:
    `GET /organizations/{organization_id}/projects/{project_id}/tasks/{task_id}/activities`

Organization activity filters: - `entity_type` - `actor_id` - `action` -
`limit` - `offset`

Project/task activity support pagination.

Activity response: - `id` - `organization_id` - `actor_id` (nullable) -
`actor_name` - `entity_type` - `entity_id` - `action` - `metadata` -
`created_at`

UI: - Activity timeline with avatar/initials, actor, action summary,
entity link, and relative timestamp. - Filter controls on organization
activity. - Load-more pagination. - Friendly fallback text when metadata
contains an unfamiliar action. - Do not expose raw metadata JSON as the
primary UI.

Because metadata is extensible, write a resilient activity formatter
with known action mappings and a generic fallback.

### 7.13 Members

Route: `/app/members`

API: - `GET /organizations/{organization_id}/members` -
`GET /organizations/{organization_id}/members/{user_id}` -
`DELETE /organizations/{organization_id}/members/{user_id}` -
`DELETE /organizations/{organization_id}/members/me` -
`PUT /organizations/{organization_id}/members/{user_id}/role`

Member roles: - `admin` - `member` - `viewer`

UI: - Member directory table: name, email, role, joined date, actions. -
Search/filter locally for the loaded member list. - Member detail
panel. - Role selector for authorized admins. - Remove member action for
authorized admins. - Leave organization action for the current user. -
Confirmation dialog for removal/leave. - Explain last-admin protection
when API returns `409`.

Role behavior: - `admin`: organization administration. - `member`:
standard collaboration role. - `viewer`: read-only experience.

The backend remains authoritative. The UI should derive visible actions
from the current user's role, but must handle `403` even when an action
was displayed.

Do not assume the exact permission matrix beyond what the backend
enforces. Confirm role capabilities with the backend's permission map
and document them in a frontend `permissions.ts` helper.

### 7.14 Invitations

Route: `/app/invitations`

API: - `POST /organizations/{organization_id}/invitations` -
`GET /organizations/{organization_id}/invitations` -
`DELETE /organizations/{organization_id}/invitations/{invitation_id}` -
`POST /invitations/accept`

Invite form: - Email. - Role (admin/member/viewer; default member). -
Submit invite.

Invitation list: - Email. - Role. - Invited date. - Expiry date. -
Accepted/revoked state. - Delivery status where returned. - Revoke
action for active invitations.

The create response may contain `delivery_status` and an optional
`token`. The UI should display delivery status honestly. Do not promise
an email was sent if delivery is deferred or otherwise not confirmed.
Never expose invitation tokens in normal member-facing UI or logs. If
the backend's development flow returns a token for manual testing, show
it only in a development-only, clearly labelled area.

Handle duplicate active invitation/membership conflict (`409`) with a
useful message.

### 7.15 Organization settings

Route: `/app/settings/organization`

API: - `GET /organizations/{organization_id}` -
`PUT /organizations/{organization_id}` -
`DELETE /organizations/{organization_id}`

UI: - Organization name. - Slug. - Save changes. - Delete organization
section at the bottom, visually separated and destructive. - Delete
confirmation must explain that organization deletion affects its
projects/tasks/members according to backend/database behavior; verify
cascade semantics before making precise claims.

### 7.16 Profile and security settings

Profile route: - `GET /profile` - `PUT /profile`

Profile form: - Full name. - Email shown as read-only unless an
email-change API is added.

Security: - `PUT /profile/password` with current and new password. -
Explain that password change revokes all refresh tokens, so the user
should expect to sign in again on other sessions. - On success, clear
local session and require re-authentication if the backend invalidates
current refresh session.

Logout: - `POST /auth/logout` with `{ "refresh_token": "..." }`. - Clear
local session even if logout request fails, while reporting that
server-side revocation could not be confirmed. - Do not send logout
request with an access token in place of the refresh token.

------------------------------------------------------------------------

## 8. Authentication and session architecture

The API contract uses Bearer JWT. Login returns: - `access_token` -
`refresh_token` - `token_type` - `expires_in` (example: 900 seconds)

Refresh: `POST /auth/refresh` with `{ "refresh_token": "..." }`

Logout: `POST /auth/logout` with `{ "refresh_token": "..." }`

### Recommended architecture

Prefer a Next.js Backend-for-Frontend (BFF) session boundary if the
deployment architecture allows it: - Browser talks to same-origin
Next.js route handlers. - Next.js stores access and refresh tokens in
Secure, HttpOnly, SameSite cookies. - Next.js BFF attaches Bearer access
token to Go API requests. - Refresh tokens are never exposed to browser
JavaScript. - Cookie/CSRF protections are configured correctly.

This requires implementing Next.js route handlers or server-side session
utilities; the Go API contract itself does not set cookies. If a BFF is
not part of the initial scope, explicitly document the chosen browser
token storage strategy and its security trade-offs. Do not put refresh
tokens in `localStorage` by default.

### Refresh flow

1.  API request returns `401`.
2.  Prevent multiple simultaneous refresh attempts with a single-flight
    refresh mechanism.
3.  Call refresh endpoint with current refresh token.
4.  Replace both tokens with rotated values.
5.  Retry the original request once.
6.  If refresh fails, clear session and redirect to login.
7.  Never retry a request indefinitely.
8.  Do not treat `403` as an expired token.

### Session startup

-   Restore session through the BFF/session endpoint if using HttpOnly
    cookies.
-   Otherwise read the chosen storage and validate by calling
    `/profile`.
-   Load profile and organization list.
-   Do not expose authenticated pages before session resolution.

------------------------------------------------------------------------

## 9. API client and data architecture

### 9.1 API client

Create one typed API layer. It must: - Use `API_BASE_URL` from
environment/config. - Attach bearer token through the agreed session
layer. - Set JSON content type for JSON requests. - Support
`AbortSignal`. - Handle `204 No Content`. - Parse the
`{ "error": "..." }` error shape defined by OpenAPI. - Normalize errors
into a typed `ApiError`. - Never log credentials, tokens, invitation
tokens, or password payloads.

Example shape:

``` ts
export type ApiError = {
  status: number;
  message: string;
  fieldErrors?: Record<string, string>;
};

export async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  // Shared implementation; not a component-level fetch.
  throw new Error("Implementation placeholder");
}
```

### 9.2 DTOs

Use OpenAPI-generated types where practical (for example,
`openapi-typescript`). Keep API DTOs separate from UI view models. Never
use Go database structs as frontend types.

Important response shapes: - Registration returns a user object, not
tokens. - Login/refresh return token objects. - Project list returns an
array of projects. - Task list returns `{ data, pagination }`. -
Comment/activity list returns `{ data, pagination }`. -
Member/invitation lists return arrays. - Delete and password-change
operations may return `204` with no body.

### 9.3 Query keys

Use stable organization-scoped query keys:

``` ts
export const queryKeys = {
  profile: ["profile"] as const,
  organizations: ["organizations"] as const,
  organization: (organizationId: string) =>
    ["organization", organizationId] as const,
  members: (organizationId: string) =>
    ["organization", organizationId, "members"] as const,
  invitations: (organizationId: string) =>
    ["organization", organizationId, "invitations"] as const,
  projects: (organizationId: string) =>
    ["organization", organizationId, "projects"] as const,
  project: (organizationId: string, projectId: string) =>
    ["organization", organizationId, "projects", projectId] as const,
  tasks: (organizationId: string, projectId: string, filters: object) =>
    ["organization", organizationId, "projects", projectId, "tasks", filters] as const,
  comments: (organizationId: string, projectId: string, taskId: string) =>
    ["organization", organizationId, "projects", projectId, "tasks", taskId, "comments"] as const,
  activities: (organizationId: string, scope: object) =>
    ["organization", organizationId, "activities", scope] as const,
};
```

When the active organization changes: - Cancel in-flight requests scoped
to the previous organization. - Ensure query keys include the
organization ID. - Do not display stale data from the previous
organization while the next organization loads. - Clear user-specific
cache on logout.

### 9.4 Mutation invalidation

After creating/updating/deleting a project: - Invalidate organization
project list. - Invalidate project detail. - Invalidate dashboard live
data where applicable.

After creating/updating/deleting a task: - Invalidate task
list/detail. - Invalidate project activity and task activity. -
Invalidate dashboard live data where applicable.

After member/role/invitation mutations: - Invalidate members,
invitations, organization list/details, and permission-derived UI as
appropriate.

After comment mutations: - Invalidate comments and task activity.

Prefer invalidation/refetch initially. Add optimistic updates only when
rollback and reconciliation are tested.

------------------------------------------------------------------------

## 10. Permissions and role-aware UX

The API enforces organization permissions. The frontend should improve
usability by hiding or disabling actions the current user is not allowed
to perform, but the server remains authoritative.

Roles in the OpenAPI contract: - `admin` - `member` - `viewer`

Create a centralized permission helper that maps known role capabilities
only after confirming the backend permission map. Avoid scattered checks
such as `role === "admin"` throughout the component tree.

Examples of UI behavior: - Hide project/task creation controls when the
current role cannot create. - Hide edit/delete controls when the role
cannot update/delete. - Show read-only task/project views for viewers. -
Show member role/invitation administration only to authorized users. -
If an action returns `403`, show a permission message and refresh
relevant membership/role data.

Do not assume the OpenAPI summary text is a complete permission matrix.
Backend middleware/service logic is the final contract.

------------------------------------------------------------------------

## 11. Mock data strategy for unfinished visual surfaces

Mock data is explicitly allowed for dashboard/aggregate surfaces that do
not yet have endpoints. It must be architected so it can be replaced
without rewriting components.

### Required pattern

-   Keep fixtures under `features/<feature>/mocks/`.
-   Define a provider/repository interface.
-   Have separate live and mock implementations.
-   Select mode through a development configuration flag, not through
    scattered component conditionals.
-   Show a `Demo data` badge on each mock-backed chart/card/list.
-   Never use mock values to make real decisions, permissions, or
    mutation requests.
-   Never send demo IDs to the API.
-   Disable destructive actions on mock-only rows.
-   Provide a subtle explanatory tooltip: "Illustrative data. Connects
    to live workspace data when the required endpoint is available."

### Surfaces allowed to use mock data initially

1.  Dashboard metric cards.
2.  Task status distribution chart.
3.  Project progress chart/list.
4.  Global "My Tasks" list if cross-project query is unavailable.
5.  Upcoming deadlines widget if it depends on cross-project
    aggregation.
6.  Global search suggestions/results if the user has not searched
    loaded live project/task data.

### Surfaces that should use live API data now

-   Registration/login/profile.
-   Organization list/create/get/update/delete.
-   Members and roles.
-   Invitations and acceptance.
-   Project CRUD.
-   Project-scoped task CRUD/list/filter.
-   Task comments.
-   Organization/project/task activity feeds.

Do not mock a feature whose endpoint exists merely because wiring it is
inconvenient.

------------------------------------------------------------------------

## 12. Search

The top-level global search UI should be included in the shell.

Initial behavior: - Search projects already loaded from the active
organization. - Search tasks only within the currently loaded
project/task data or a selected project. - Group results into Projects
and Tasks. - Show an explanatory "Search across all projects is coming
soon" message when the search scope is incomplete.

Future endpoint recommendation:
`GET /organizations/{organization_id}/search?q=...&types=project,task`

Search must always be organization-scoped.

------------------------------------------------------------------------

## 13. Loading, empty, error, and feedback states

Every data-driven feature must implement:

**Loading** - Skeletons matching the component shape. - Disable
duplicate form submissions. - Keep stable layout to avoid content jumps.

**Empty** - Explain why the section is empty. - Provide the next useful
action. - Example: "No projects yet. Create your first project to
organize work."

**Error** - Friendly message, safe retry action. - Preserve independent
successful sections. - Never display SQL/database details or stack
traces.

**Forbidden (`403`)** - Explain the user lacks access. - Provide a safe
navigation path. - Do not endlessly retry.

**Unauthorized (`401`)** - Attempt refresh once according to the session
flow. - If refresh fails, clear session and redirect to login.

**Not found (`404`)** - Show a scoped not-found state. - Do not reveal
whether a resource exists in another organization/project.

**Conflict (`409`)** - Explain the conflict: duplicate email, slug,
project name, invitation, or last-admin restriction as appropriate.

**No content (`204`)** - Treat as success without trying to parse JSON.

Use toast notifications for successful lightweight mutations and inline
errors for form validation.

------------------------------------------------------------------------

## 14. Accessibility and responsive requirements

Target WCAG 2.2 AA where practical.

-   All actions keyboard accessible.
-   Visible focus indicators.
-   Semantic headings and landmarks.
-   Proper labels and descriptions for inputs.
-   Dialog focus trap and focus restoration.
-   Accessible names for icon-only buttons.
-   Tables with semantic headers.
-   Charts accompanied by textual summaries.
-   Status not conveyed by color alone.
-   Touch targets comfortable on mobile.
-   Respect reduced motion.
-   Do not use hover as the only way to reveal essential actions.

------------------------------------------------------------------------

## 15. Suggested frontend project structure

Adapt to the existing repository if it already has a structure; avoid
duplicate abstractions.

``` text
src/
  app/
    (public)/
      page.tsx
      login/
      register/
      invite/accept/
    (workspace)/
      app/
        layout.tsx
        loading.tsx
        error.tsx
        page.tsx
        projects/
          page.tsx
          new/
          [projectId]/
            page.tsx
            tasks/[taskId]/
        tasks/
        activity/
        members/
        invitations/
        settings/
          profile/
          security/
          organization/
    api/                         # BFF route handlers, if adopted
      auth/
      session/
  components/
    ui/
    layout/
      app-sidebar.tsx
      app-header.tsx
      workspace-switcher.tsx
      user-menu.tsx
      mobile-navigation.tsx
    feedback/
      loading-skeleton.tsx
      empty-state.tsx
      error-state.tsx
      confirm-dialog.tsx
      demo-data-badge.tsx
  features/
    auth/
      api/
      components/
      hooks/
      schemas/
      types/
    organizations/
      api/
      components/
      hooks/
      schemas/
      types/
    dashboard/
      api/
      components/
      hooks/
      mocks/
      types/
    projects/
      api/
      components/
      hooks/
      schemas/
      types/
    tasks/
      api/
      components/
      hooks/
      schemas/
      mocks/
      types/
    comments/
    activity/
    members/
    invitations/
    settings/
  lib/
    api/
      client.ts
      errors.ts
      endpoints.ts
    auth/
      session.ts
      guards.ts
    query/
      query-client.ts
      query-keys.ts
    permissions/
      permissions.ts
    utils/
  providers/
    app-providers.tsx
  types/
    api.generated.ts
```

------------------------------------------------------------------------

## 16. Testing strategy

### Unit tests

-   API client success, `204`, error parsing, abort behavior.
-   Refresh single-flight and retry-once behavior.
-   Query-key organization scoping.
-   Zod schemas.
-   Status/priority labels.
-   Activity metadata formatter.
-   Permission helper.

### Component tests

-   Registration and login.
-   Organization onboarding and switcher.
-   Project create/edit/delete.
-   Task create/edit/status/priority/assignee.
-   Comment create/edit/delete.
-   Member role and removal actions.
-   Invitation creation/revocation/acceptance.
-   Loading, empty, forbidden, conflict, and error states.
-   Demo-data badge and disabled demo-row actions.

### Integration tests

-   Registration then login.
-   Refresh and logout.
-   Organization create/list/switch.
-   Project CRUD.
-   Task CRUD and filtering/pagination.
-   Explicit null clearing nullable task fields.
-   Comments and activity.
-   Member role update and last-admin conflict.
-   Invitation acceptance and email mismatch.
-   Cache isolation when switching organizations.
-   `401`, `403`, `404`, `409`, `500`, and network failure.

### End-to-end journeys (Playwright)

1.  Register a new user.
2.  Log in.
3.  Create an organization.
4.  Create a project.
5.  Create a task.
6.  Assign the task to an organization member.
7.  Change status and priority.
8.  Add a comment.
9.  Review task/project activity.
10. Invite another member.
11. Change a member role (admin account).
12. Switch organization.
13. Update profile/password.
14. Log out.
15. Verify protected routes redirect after logout.

Use a dedicated test API/database. Never run destructive E2E tests
against production data.

------------------------------------------------------------------------

## 17. Implementation milestones and exit criteria

### Milestone 0 --- Contract alignment

-   Compare OpenAPI paths/methods against actual Chi router.
-   Resolve the task `PUT` vs `PATCH` mismatch.
-   Confirm actual JSON response bodies, especially list wrappers and
    invitation create response.
-   Confirm permission matrix and auth token rotation behavior.
-   Generate TypeScript API types.

**Exit:** No frontend endpoint or payload is based on guesswork.

### Milestone 1 --- Visual foundation

-   Next.js App Router and strict TypeScript.
-   Tailwind tokens and typography.
-   Responsive shell, sidebar, header, menus.
-   Shared buttons, inputs, dialogs, tables, badges, skeletons,
    empty/error states.
-   TanStack Query provider.

**Exit:** Responsive shell is complete with placeholder route content.

### Milestone 2 --- Authentication

-   Register/login.
-   Session strategy/BFF.
-   Refresh and logout.
-   Profile fetch and protected routes.

**Exit:** User can register, sign in, reload, refresh session, and sign
out.

### Milestone 3 --- Organization onboarding and settings

-   Create/list/select organization.
-   Organization details/update/delete.
-   Invitation acceptance.
-   Workspace switcher.

**Exit:** User can enter and switch between real organizations.

### Milestone 4 --- Projects

-   Project list/detail/create/update/delete.
-   Search within loaded projects.
-   Empty/error/permission states.

**Exit:** Project CRUD works against the real API.

### Milestone 5 --- Tasks

-   Project task list.
-   Create/detail/update/delete.
-   Status/priority/assignee quick updates.
-   Search, filters, pagination.
-   Cross-project task center UI with mock provider until endpoint
    exists.

**Exit:** Project-scoped task workflows work against the real API;
demo-only global widgets are clearly labelled.

### Milestone 6 --- Collaboration

-   Members.
-   Role updates/removal/leave organization.
-   Invitations.
-   Comments.

**Exit:** Collaboration flows work against the documented API and handle
permission/conflict cases.

### Milestone 7 --- Activity and dashboard

-   Organization/project/task activity.
-   Dashboard design with mock metrics/progress/aggregate widgets.
-   Live activity feed.
-   Dashboard data provider abstraction.

**Exit:** Dashboard is visually complete; each widget clearly indicates
live or demo data.

### Milestone 8 --- Hardening

-   Accessibility review.
-   Responsive review.
-   E2E flows.
-   Error handling and session edge cases.
-   Performance and bundle review.
-   Production environment configuration.

**Exit:** Critical journeys pass automated tests and the app is
deployable.

------------------------------------------------------------------------

## 18. Acceptance criteria

The frontend is ready for its first complete release when:

1.  A new user can register and sign in.
2.  Session refresh and logout use the documented token flow safely.
3.  A user can create an organization and switch between organizations
    they belong to.
4.  A user can create, view, update, and delete projects.
5.  A user can create, view, filter, update, and delete tasks within a
    project.
6.  Task nullable fields can be cleared without unintentionally
    resetting other fields.
7.  Members can be listed and role-managed according to backend
    permissions.
8.  Invitations can be created, listed, revoked, and accepted.
9.  Users can comment on tasks and review activity feeds.
10. The dashboard and global task center look complete even while
    aggregate endpoints are pending.
11. Every mock-backed widget is explicitly labelled and isolated from
    live API data.
12. Organization switching never leaks cached data from the previous
    organization.
13. Unauthorized, forbidden, not-found, conflict, loading, empty, and
    network error states are handled.
14. The app is responsive and keyboard accessible.
15. No secrets, passwords, or tokens are logged or exposed in client
    bundles.

------------------------------------------------------------------------

## 19. Future backend endpoints recommended

These are enhancements, not blockers for building the frontend UI.

### Dashboard aggregation

`GET /organizations/{organization_id}/dashboard`

Provides metrics, task status breakdown, project progress, my tasks,
upcoming deadlines, and recent activity.

### Cross-project task listing

`GET /organizations/{organization_id}/tasks`

Supports organization-wide task views and "My Tasks" without issuing one
request per project.

### Global search

`GET /organizations/{organization_id}/search?q=...`

Searches projects and tasks within the active organization.

### Notifications

`GET /organizations/{organization_id}/notifications`
`PATCH /organizations/{organization_id}/notifications/{notification_id}`

Supports notification inbox, unread count, and read state.

### Optional future enhancements

-   Dashboard date-range aggregation.
-   Project-level task summary endpoint.
-   Bulk task updates.
-   Task ordering/drag-and-drop persistence.
-   Saved filters/views.
-   Real-time activity updates via SSE/WebSocket.
-   File attachments.
-   Task labels/tags.
-   Calendar view and integrations.

Do not block the initial frontend on these endpoints. Build the designed
surfaces with the mock/provider strategy above where specified, and
replace the mock provider when the API is ready.

------------------------------------------------------------------------

## 20. Instructions for implementation agents

If this document is given to an AI coding agent:

1.  First inspect the existing frontend repository and backend
    `openapi.yaml`.
2.  Do not overwrite an existing project structure without explaining
    why.
3.  Reconcile the task update `PUT`/`PATCH` discrepancy before
    generating API calls.
4.  Generate or derive TypeScript DTOs from OpenAPI; do not invent
    payload shapes.
5.  Implement the application in the milestone order above.
6.  Build the visual shell and design tokens before feature pages.
7.  Use real endpoints for all documented features.
8.  Use mock fixtures only for the explicitly identified
    aggregation/search surfaces without endpoints.
9.  Label mock data in the UI and isolate it behind provider interfaces.
10. Do not create fake users, organizations, projects, tasks, comments,
    invitations, or activity for live screens.
11. Do not bypass backend permission checks.
12. Do not put tokens or secrets in logs or public environment
    variables.
13. Write tests for each milestone and run them before proceeding.
14. At the end of each milestone, summarize files changed, API routes
    integrated, tests run, unresolved API discrepancies, and the next
    milestone.
15. Do not implement all milestones in one giant code-generation pass.
    Keep changes reviewable and production-oriented.

**Final product expectation:** TeamFlow should look and behave like a
cohesive, polished project-management SaaS application, with a complete
user journey and a clean boundary between live backend capabilities and
clearly marked demo-backed dashboard enhancements.
