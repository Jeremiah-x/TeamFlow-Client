# TeamFlow Frontend

Multi-tenant project and task management web application built with Next.js App Router, React, TypeScript, Tailwind CSS, TanStack Query, React Hook Form, Zod, Recharts, and Radix UI primitives.

Integrates directly with the **TeamFlow Go REST API** (`teamflow-api`).

## Environment Setup

Copy `env.example` to `.env.local`:

```bash
cp env.example .env.local
```

Variables:

- `API_BASE_URL` (server-side only): Base URL of the TeamFlow Go API (default `http://localhost:8080`).
- `NEXT_PUBLIC_API_BASE_URL`: Public reference URL (client calls same-origin Next.js BFF endpoints `/api/auth/*` and `/api/proxy/*`).
- `NEXT_PUBLIC_DEMO_MODE`: Set to `true` (default) to display isolated, clearly labelled `Demo data` widgets for dashboard aggregations that do not yet have backend endpoints. Set to `false` to hide demo widgets.

## Development & Verification

```bash
npm install
npm run dev
```

Checks:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

End-to-end tests (requires Playwright Chromium browser installed):

```bash
npx playwright test
```

## Architecture & Security Decisions

- **BFF Cookie Session Layer (`app/api/auth/*` & `app/api/proxy/[...path]`)**:
  - The Go API returns Bearer JWT `access_token` + `refresh_token` payloads without CORS headers or cookies.
  - Next.js Route Handlers store access and refresh tokens in `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production), attach `Authorization: Bearer <token>` server-side, and share a single-flight refresh lock (`lib/auth/server-session.ts`) so concurrent `401` responses trigger only one `/auth/refresh` rotation.
  - Client-side `apiRequest` (`lib/api/client.ts`) also uses single-flight refresh coordination and clears local session state if refresh fails.
- **Tenant Isolation**:
  - Active organization ID is verified against the authenticated user's `GET /organizations` membership list on startup (`features/organizations/hooks/use-organization-context.tsx`).
  - All organization-scoped TanStack Query keys include `organizationId` (`lib/query/query-keys.ts`), and switching organizations cancels/removes previous-organization queries.
- **Permission-Aware UI**:
  - `lib/permissions/permissions.ts` mirrors `teamflow-api/internal/service/organization_service.go` (`admin`, `member`, `viewer`) and `comment_service.go` (`author` or `admin` for comment edit/delete). Backend authorization remains authoritative.

## Backend Contract Notes & Known Limitations

- **Task Update Method (`PUT` vs `PATCH`)**: `teamflow-api/internal/server/router.go` registers `PUT /organizations/{organization_id}/projects/{project_id}/tasks/{task_id}` for general partial updates (`OptionalField` semantics) and `PATCH` for `/status`, `/priority`, and `/assignee`. The frontend matches the actual router (`PUT` for general task edits via `buildTaskUpdatePayload`, `PATCH` for quick inline changes).
- **Dashboard Aggregations & Cross-Project Tasks**: Not yet exposed by the Go API. The dashboard metric cards, monthly overview chart, and cross-project "My Tasks" demo view are isolated behind `features/dashboard/api/dashboard-repository.ts` and `features/dashboard/mocks/dashboard-fixtures.ts`, and every mock-backed surface renders a `Demo data` badge. Live `Your Projects` and `Recent Activity` widgets consume real API endpoints and are labelled `Live`.
- **Global Search & Notifications**: Global search searches only already-loaded projects/tasks in the active organization with an explicit scope notice. The notifications bell displays a `Coming soon` popover with no fabricated unread counts.
- **Password Reset**: Forgot/reset-password screens are omitted until backend endpoints exist.
