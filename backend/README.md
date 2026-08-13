# SchoolERP Backend — Assignment & Submission Module

This is your existing **SchoolERP** ASP.NET Core backend, extended with a new
**Assignment & Submission Management** module that follows the same
Clean Architecture / permission-based-auth pattern already used throughout
the project (Notice, Exam, Result, etc.).

> This is the **backend** half of the project — see `../frontend/README.md`
> for the Next.js/React/TypeScript client.
>
> **Database note**: this backend runs entirely on **PostgreSQL** (it
> previously used a hybrid SQL Server + MongoDB setup — see git history if
> you're curious). See "Database" and "Setup instructions" below. The
> `InitialCreate` EF migration is already checked in under
> `src/SchoolERP.Infrastructure/Migrations/` — no need to generate one
> yourself, just apply it with `dotnet ef database update`.

## What was added

**Domain**
- `Assignment` entity — title, description, deadline, max marks, Draft/Published status, class/section/subject/teacher links, late-submission and resubmission toggles.
- `Submission` entity — one per student per assignment, answer text/attachment, Submitted/Late/UnderReview/ReturnedForRevision/Graded status, marks + feedback.
- `AssignmentStatus`, `SubmissionStatus` enums.
- New permissions: `Assignment.View/Create/Edit/Delete/Publish`, `Submission.View/Submit/Grade/ManageStatus`.
- A nullable `Student.UserId` (+ unique index) was added so a Student's login account can be resolved to their Student record — the original schema only had this link for Employees/Teachers.
- Fixed a pre-existing typo in `Student.Results`/`ExamSchedule.Results` (was typed as a class literally named `r`).

**Application**
- Full DTO set (Create/Update/Query/Read) for both features.
- `IAssignmentRepository` / `IAssignmentService`, `ISubmissionRepository` / `ISubmissionService`.
- FluentValidation validators, AutoMapper profiles.

**Infrastructure**
- EF Core configurations, repositories, and services implementing all business rules:
  - Assignment: Draft → Published workflow; core fields lock once a submission exists; only the owning teacher (or Admin) can edit/publish/delete.
  - Submission: one submission per student per assignment; auto-marked **Late** if past deadline (only if the assignment allows it, otherwise rejected); resubmission only before the deadline, only if allowed, and only if not yet graded; grading enforces `MarksObtained <= Assignment.MaxMarks`; only the owning teacher (or Admin) can grade / change status.
- `RolePermissionSeeder` updated so the **Teacher** and **Student** roles actually receive their relevant permissions (previously only Admin got any permissions).
- **File attachments**: `FileService` (shared by Employee/Student photos and Assignment/Submission attachments) previously only accepted image content-types, which would have silently rejected every non-image assignment/submission attachment (PDF, Word, etc.) even though the DTOs and UI support one. Added `FileValidation.IsValidDocument` (images + PDF/Word/PowerPoint/Excel/text/zip) and switched `FileService` to use it, and raised the size cap from 5MB to 10MB. Employee/Student photo uploads are unaffected since images remain in the allowed set.

**Api**
- `AssignmentsController`, `SubmissionsController` — Swagger-documented, permission-protected, resolve the caller's Teacher/Student id from the JWT automatically (no user-supplied "act as" fields).

**Tests**
- `tests/SchoolERP.Infrastructure.Tests/Services/SubmissionServiceTests.cs` — covers the core business rules the job brief asks to be tested: deadline/late handling, resubmission rules, grading bounds, and teacher/student ownership (authorization) checks.
- `tests/SchoolERP.Infrastructure.Tests/Services/AssignmentServiceTests.cs` — covers the Draft/Publish state machine (can't publish twice, can't publish past the deadline), the "locked once a submission exists" rule for edit/unpublish/delete, and teacher-ownership vs. Admin authorization checks.

## Tech stack

- ASP.NET Core 9 Web API, C#, Clean Architecture (Api / Application / Domain / Infrastructure)
- EF Core 9 + **PostgreSQL** (via `Npgsql.EntityFrameworkCore.PostgreSQL`) for the entire schema, including the new Assignment & Submission module — see "Database" below.
- JWT authentication + permission-based authorization (finer-grained than plain role-based)
- FluentValidation, AutoMapper, Swagger/OpenAPI
- xUnit + Moq for tests

## Database

The whole ERP — the 30+ pre-existing entities (users, classes, students,
teachers, exams, etc.) and the new **Assignment & Submission** module — lives
in a single **PostgreSQL** database via EF Core (`Npgsql.EntityFrameworkCore.PostgreSQL`).
`Assignment` and `Submission` are ordinary EF entities/tables (`Assignments`,
`Submissions`) with real foreign keys to `SchoolClass`/`Section`/`Subject`/
`Teacher`/`Student`, configured in `AssignmentConfiguration.cs` /
`SubmissionConfiguration.cs` and queried through `AssignmentRepository` /
`SubmissionRepository` exactly like every other feature (`NoticeRepository`,
etc.) — no separate database, no manual navigation-property hydration.

**Setup**: install PostgreSQL locally (or run
`docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=YOUR_PASSWORD -e POSTGRES_DB=SchoolERPDb --name schoolerp-postgres postgres:16`)
and set `ConnectionStrings__DefaultConnection` (see `.env.example`), e.g.
`Host=localhost;Port=5432;Database=SchoolERPDb;Username=postgres;Password=YOUR_PASSWORD;`.

## Project structure

```
SchoolERP/
  src/
    SchoolERP.Domain/          entities, enums, constants
    SchoolERP.Application/     DTOs, interfaces, validators, mapping profiles
    SchoolERP.Infrastructure/  EF Core, repositories, services, migrations, seed data
    SchoolERP.Api/             controllers, auth, swagger, Program.cs
  tests/
    SchoolERP.Application.Tests/
    SchoolERP.Infrastructure.Tests/   <- Submission business-rule tests live here
    SchoolERP.Api.Tests/
  SchoolERP.sln
```

## Setup instructions

1. **PostgreSQL**: install PostgreSQL locally, or run
   `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=YOUR_PASSWORD -e POSTGRES_DB=SchoolERPDb --name schoolerp-postgres postgres:16`.
2. Copy `.env.example` values into `src/SchoolERP.Api/appsettings.Development.json` under the matching keys (`ConnectionStrings:DefaultConnection`, `Jwt:Key`, etc.) — do **not** commit real secrets.
3. **Restore & build**:
   ```bash
   cd SchoolERP
   dotnet restore
   dotnet build
   ```
4. **Apply the EF migration**. The `InitialCreate` migration (covering the
   full schema, including `Assignments`/`Submissions`) is already checked in
   under `src/SchoolERP.Infrastructure/Migrations/` — just apply it against
   your PostgreSQL database:
   ```bash
   cd src/SchoolERP.Infrastructure
   dotnet ef database update --startup-project ../SchoolERP.Api
   ```
   (If you later change an entity, generate a follow-up migration with
   `dotnet ef migrations add <Name> --startup-project ../SchoolERP.Api`.)
5. **Run the API**:
   ```bash
   cd src/SchoolERP.Api
   dotnet run
   ```
   Swagger UI opens at `/swagger` in Development.

## Running tests

```bash
cd SchoolERP
dotnet test
```

## Demo credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@schoolerp.com | Admin@123 |
| Teacher | teacher@schoolerp.com | Teacher@123 |
| Student | student@schoolerp.com | Student@123 |

Seeded automatically by `DataSeeder` on first run (via `DemoAcademicDataSeeder`), along with:
- One School, one Class ("Class 6"), one Section ("A"), one Subject ("Mathematics")
- The Teacher account linked to a real Employee/Teacher profile ("Rahim Uddin")
- The Student account linked to a real Student profile ("Karim Hossain", Class 6 / Section A)
- One published sample Assignment ("Chapter 3 — Fractions Worksheet") and one ungraded sample Submission from the demo student — log in as the Teacher to try grading it, or as the Student to see it in "My Assignments" / "My Submissions".

## Assumptions

- One submission per student per assignment; "updating" a submission overwrites the same record rather than creating submission history/versions.
- "Assign an assignment to a specific class/course" is modeled as `SchoolClassId` (required) + optional `SectionId` (assignment applies to the whole class if no section is set) + `SubjectId`.
- A teacher may only manage (edit/publish/delete/grade) assignments and submissions they own; an Admin can manage all of them.
- Late submission and resubmission are per-assignment toggles set by the teacher at creation time.

## Known limitations / remaining work

1. `AssignmentService` and `SubmissionService` now both have dedicated unit tests (see "Tests" above). The repositories, controllers, and `ClassSubjectService`/`SubjectTeacherService` (used by the new Admin screens) still don't have dedicated tests.
2. **A real MongoDB Atlas connection string (with a live username/password) was found committed in `appsettings.json` in the original submission and has been removed/blanked out.** If that MongoDB user's password hasn't been rotated yet, do that now — treat it as compromised since it was in a file about to be pushed to a public/shared repo. This is now moot for the app itself (MongoDB has been removed entirely), but the credential should still be rotated since it was exposed.
