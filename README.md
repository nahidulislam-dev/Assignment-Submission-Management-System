# Assignment & Submission Management System — SchoolERP

Submission for the **Assistant Software Engineer** recruitment project
(OnnoRokom Projukti Limited). Deadline: 14 August 2026.

## Start here — what to evaluate

The brief asks for a role-based **Assignment & Submission Management
System**. That's the deliverable this README is written around; everything
else in this repo is clearly marked as additional and optional to review.

| Brief requirement | Where it lives |
|---|---|
| Admin: manage users | `/admin/users` · `UserController` |
| Admin: manage classes/courses and subjects | `/admin/academics` · `SchoolClassesController` / `SectionsController` / `SubjectsController` |
| Admin: assign teachers to subjects/classes | `/admin/teaching` · `SubjectTeachersController` |
| Admin: view all assignments and submissions | `/assignments`, `/submissions/[id]` (Admin sees everything, server-enforced) |
| Teacher: create/update/delete assignments, draft/publish | `/assignments/new`, `/assignments/[id]` · `AssignmentsController` |
| Teacher: view submissions, grade, change status | `/submissions/[id]` · `SubmissionsController` |
| Student: view assignments for their class, submit, update before deadline | `/assignments`, `/assignments/[id]` |
| Student: view status, marks, feedback | `/assignments/[id]`, `/dashboard` |
| JWT auth + role-based authorization | `AuthController`, `PermissionAuthorize` attribute on every controller |
| Unit tests: business rules, authorization, submission workflow | `backend/tests/SchoolERP.Infrastructure.Tests/Services/{Assignment,Submission}ServiceTests.cs` |
| Swagger/OpenAPI, validation, error handling, logging | `backend/README.md` → "Tech stack" |

Full setup: **`backend/README.md`** then **`frontend/README.md`**.

## Quick start

1. **`backend/README.md`** — PostgreSQL setup, `dotnet ef database update`, `dotnet run`. Swagger at `/swagger`.
2. **`frontend/README.md`** — `npm install && npm run dev`, opens at `/login`.

## Demo credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@schoolerp.com | Admin@123 |
| Teacher | teacher@schoolerp.com | Teacher@123 |
| Student | student@schoolerp.com | Student@123 |

Seeded automatically on first run — see `backend/README.md` → "Demo credentials" for what's pre-loaded (a sample class, subject, published assignment, and one ungraded submission ready to grade).

## A note on scope — please read this

The backend started from an existing personal **SchoolERP** project of mine
(ASP.NET Core, Clean Architecture) that already covered a full school
ERP — 30+ entities across academics, exams, attendance, payroll, notices,
SMS, etc. — built before this recruitment task. For this submission:

- The **Assignment & Submission module** (domain, application, infrastructure,
  API, tests) was built from scratch to the brief's exact requirements.
- The **Admin screens the brief asks for** — users, classes/sections/subjects,
  teacher-subject assignment — were built on the frontend for this
  submission (the backend endpoints already existed).
- A few **additional Admin screens** (Students, Guardians, Roles &
  Permissions, curriculum/class-subject mapping) were also built on the
  frontend for this submission, on top of pre-existing backend endpoints,
  to show more of what the stack can do. **These go beyond what the brief
  requires** — feel free to skip them; they're listed separately below so
  they don't get confused with the core deliverable.
- The rest of the pre-existing backend (Exams, Attendance, Payroll, SMS,
  Notices, Academic Years, etc.) has **no frontend in this submission** and
  is not part of this deliverable — it's simply still present in the
  codebase because the backend was extended rather than started empty.

### Core deliverable (what the brief asks for)

- Assignment & Submission workflow end-to-end, all three roles
- Admin: Users, Classes/Sections/Subjects, Teacher-subject assignment
- JWT auth, role/permission-based authorization
- PostgreSQL, EF Core migrations, seed data
- Swagger, validation, structured error handling, logging
- Unit tests for the Assignment/Submission business rules and authorization

### Additional, beyond the brief (optional to review)

- `/admin/students`, `/admin/guardians` — student roster & guardian directory
- `/admin/roles` — fine-grained Role/Permission management (~127 permissions)
- `/admin/permissions` — define the individual permission records themselves
- Curriculum (class ↔ subject) mapping inside `/admin/academics`
- `/dashboard` — role-aware overview/stats page
- Pre-existing backend-only modules with no UI here: Exams, Attendance,
  Payroll, Notices, SMS, Academic Years, and more (see
  `backend/src/SchoolERP.Api/Controllers` for the full list)

## Assumptions & known limitations

See `backend/README.md` and `frontend/README.md` — each documents its own
assumptions and what's not yet built, as requested by the brief.

## Development notes

A running log of fixes and additions made while preparing this submission —
kept for transparency, not required reading:

- **Database migrated to PostgreSQL.** The backend previously used a hybrid
  SQL Server + MongoDB setup; it's now a single PostgreSQL database via EF
  Core, with the `InitialCreate` migration generated and committed under
  `backend/src/SchoolERP.Infrastructure/Migrations/`.
- **Security fix — submission authorization.** `SubmissionsController`'s list
  and get-by-id endpoints had no ownership scoping: any Teacher or Student
  could enumerate or fetch any submission in the school via the raw API
  (the frontend always called it correctly-scoped, so this wasn't visible
  through the UI). Fixed to mirror the scoping pattern `AssignmentsController`
  already used — a Teacher is now restricted server-side to submissions for
  assignments they own, a Student to their own submissions, regardless of
  what the request asks for.
- **Security fix — assignment authorization.** The same gap existed the other
  way round: `AssignmentsController.GetById` had no scoping at all, so a
  Teacher could fetch another teacher's assignment (including drafts) and a
  Student could fetch any assignment from any class, including unpublished
  ones, just by requesting the id directly. Fixed so a Teacher can only fetch
  an assignment they own, a Student only an assignment that is both published
  and visible to their class/section, and an Admin any assignment — with a
  new controller-level test suite (`AssignmentsControllerTests.cs`) covering
  each case.
- **Security fix — leaked credential.** A live MongoDB Atlas connection
  string was committed in `appsettings.json` in the original codebase; it's
  been removed. Rotate that MongoDB user's password if you haven't already.
- **Enum serialization fix.** The API was serializing enums
  (`AssignmentStatus`, `SubmissionStatus`, etc.) as raw integers by default,
  while the frontend's TypeScript types and every status comparison
  (`assignment.status === "Published"`) expect the string name. This broke
  the Publish button's label, dashboard draft/published filtering, and the
  submission "return for revision" action (which sent a string the backend
  couldn't deserialize as a number). Fixed globally with a
  `JsonStringEnumConverter` in `Program.cs`.
- **Admin screens added**: user creation + role assignment (with full
  edit/delete), class/section/subject management with full CRUD, curriculum
  mapping, teacher-subject assignment, student roster, and guardian
  directory — the brief's Admin responsibilities, plus a few extra screens
  noted above.
- **Attachment upload UI added** for assignments/submissions; also fixed a
  backend bug where `FileService` only accepted image content-types,
  which would have rejected every non-image attachment (PDF, Word, etc.).
- **Tests added**: `AssignmentServiceTests.cs` alongside
  `SubmissionServiceTests.cs`, covering the draft/publish state machine,
  ownership checks, and grading rules.
- **Repo hygiene**: added `.gitignore`, removed a committed `.vs/` cache
  folder, sample uploaded photos, leftover `UnitTest1.cs` scaffolding, and
  dev-tooling files not meant for submission.
