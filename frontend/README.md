# SchoolERP Frontend — Assignment & Submission

Next.js 16 (App Router) + React 19 + TypeScript client for the SchoolERP
Assignment & Submission API.

## Tech stack

- Next.js (App Router), React, TypeScript
- Tailwind CSS v4 (CSS-based `@theme`, no `tailwind.config.js`)
- Plain `fetch` API client (`src/lib/api.ts`) — no extra HTTP library
- JWT stored in `localStorage`, attached via an `Authorization: Bearer` header

## Setup

1. Copy the env file and point it at your running backend:
   ```bash
   cp .env.local.example .env.local
   # edit NEXT_PUBLIC_API_BASE_URL if your API runs on a different port
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the dev server:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 — it redirects to `/login`.

> **Note**: `next/font/google` needs internet access at build time to fetch
> Inter / Source Serif 4 / IBM Plex Mono. If you're building in an offline or
> restricted environment, switch `src/app/layout.tsx` to `next/font/local`
> with self-hosted font files, or replace the font imports with a plain CSS
> `font-family` stack.

## Pages / routes

> See the root `README.md` → "A note on scope" for which of these are the
> brief's core deliverable vs. additional screens built beyond it.

| Route | Who | What |
|---|---|---|
| `/login` | everyone | Sign in (shows demo credentials) |
| `/dashboard` | everyone | Role-aware landing page: stats and quick links (Admin sees school-wide counts, Teacher sees their own assignment/submission activity, Student sees due work and recent grades) |
| `/assignments` | Teacher/Admin | All assignments (Teacher sees only their own, server-enforced) + "New assignment" |
| `/assignments` | Student | Assignments published to their class/section |
| `/assignments/new` | Teacher/Admin | Create an assignment (saved as Draft) |
| `/assignments/[id]` | Teacher/Admin | Details, publish/unpublish, delete, submissions list |
| `/assignments/[id]` | Student | Details + submit/update their own answer, or view their grade & feedback once graded |
| `/submissions/[id]` | Teacher/Admin | Grade a submission (marks + feedback) or return it for revision |
| `/admin` | Admin | Dashboard linking to the management screens below |
| `/admin/users` | Admin | Create login accounts, assign/remove the Admin/Teacher/Student role, edit or delete a user |
| `/admin/roles` | Admin | Create/edit/delete roles, and manage exactly which of the ~127 fine-grained permissions each role grants (grouped by resource, e.g. all `Student.*` permissions together) |
| `/admin/permissions` | Admin | Define the individual permission records themselves (create/edit/delete), grouped by resource |
| `/admin/students` | Admin | Student roster: create/edit/delete a student, class/section, photo, linked guardians |
| `/admin/guardians` | Admin | Guardian directory: create/edit/delete, search by name or phone |
| `/admin/academics` | Admin | Classes, sections, and subjects — create, edit, and delete; plus a curriculum mapping panel linking which subjects belong to which class (optional or required) |
| `/admin/teaching` | Admin | Assign a teacher to a subject (so they can create assignments for it) |

Role is read from the JWT (`roles` claim returned by `/api/Auth/login`) and
kept in `AuthContext` (`src/lib/auth-context.tsx`); pages branch their UI
with `useAuth().hasRole(...)`. There is no client-side-only gate on data —
the backend's permission-based authorization is still the real enforcement;
the frontend just avoids showing controls a role can't use.

## Design

A "ledger / gradebook" visual identity, deliberately not the cream +
terracotta look AI tools default to: warm paper background, ink-navy text, a
brass accent (grading/marks), hairline row dividers instead of card shadows,
and a rotated "ink stamp" badge (`src/components/StatusStamp.tsx`) as the one
signature element, used for assignment/submission status throughout.

## Known limitations / not yet built

- Attachment upload UI: teachers can attach a file (question sheet) when creating an assignment, and students can attach a file with their answer when submitting/updating a submission. Uploaded files are shown as a download link (`AttachmentLink`) on the assignment detail, submission detail, and grading pages. Backend accepts images, PDF, Word, PowerPoint, Excel, plain text, and zip, up to 10MB (see `backend/README.md`).
- The Admin section (`/admin/*`) covers user/role management, class/section/subject management, and teacher-subject assignment, as the brief's Admin responsibilities list asks for. It doesn't cover every screen the underlying ERP's backend exposes (e.g. bulk student import) — only what's needed for this brief.
- No registration / forgot-password pages (the backend has the endpoints; only login is wired up here).
- No automated frontend tests yet (e.g. Playwright/Vitest) — the job brief's testing requirement is currently satisfied on the backend (`SubmissionServiceTests`, `AssignmentServiceTests`). The new admin pages have been verified with `tsc --noEmit` and `eslint` (both clean — 0 errors) in this environment, but not run against a live backend since neither `dotnet` nor a database is available here.
