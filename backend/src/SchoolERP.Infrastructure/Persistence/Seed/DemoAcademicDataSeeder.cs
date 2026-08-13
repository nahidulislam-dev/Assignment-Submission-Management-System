using Microsoft.EntityFrameworkCore;
using SchoolERP.Domain.Entities;
using SchoolERP.Domain.Enums;
using SchoolERP.Infrastructure.Persistence.Context;

namespace SchoolERP.Infrastructure.Persistence.Seed;

/// <summary>
/// Seeds a minimal academic dataset — one School, one SchoolClass, one
/// Section, one Subject, one Designation — and links the demo Teacher and
/// Student login accounts (created by <see cref="UserSeeder"/>) to real
/// Employee/Teacher and Student profiles. Also creates one published sample
/// Assignment with one (ungraded) sample Submission, so an evaluator can log
/// in as any of the three demo roles and immediately see the Assignment &amp;
/// Submission workflow end-to-end instead of an empty system.
/// Must run after RoleSeeder, PermissionSeeder, RolePermissionSeeder and
/// UserSeeder, and before UserRoleSeeder.
/// </summary>
public static class DemoAcademicDataSeeder
{
    public static async Task SeedAsync(SchoolERPDbContext context)
    {
        if (await context.SchoolClasses.AnyAsync())
            return;

        // --- Core academic setup -------------------------------------------------
        var school = new School
        {
            Name = "OnnoRokom Demo School",
            EIIN = "000000",
            Address = "Dhaka, Bangladesh"
        };
        context.Schools.Add(school);

        var schoolClass = new SchoolClass { Name = "Class 6", DisplayOrder = 6 };
        context.SchoolClasses.Add(schoolClass);
        await context.SaveChangesAsync();

        var section = new Section { Name = "A", ClassId = schoolClass.Id };
        context.Sections.Add(section);

        var subject = new Subject { Name = "Mathematics", Code = "MATH-06", FullMarks = 100, PassMarks = 33 };
        context.Subjects.Add(subject);

        var designation = new Designation { Name = "Assistant Teacher" };
        context.Designations.Add(designation);

        await context.SaveChangesAsync();

        // --- Link demo Teacher account to an Employee + Teacher profile ----------
        var teacherUser = await context.Users.FirstAsync(u => u.Username == "teacher.demo");

        var teacherEmployee = new Employee
        {
            EmployeeCode = "EMP-0001",
            FullName = "Rahim Uddin",
            Phone = "01700000000",
            Email = teacherUser.Email,
            JoiningDate = DateTime.UtcNow.AddYears(-1),
            IsActive = true,
            DesignationId = designation.Id,
            UserId = teacherUser.Id
        };
        context.Employees.Add(teacherEmployee);
        await context.SaveChangesAsync();

        var teacher = new Teacher
        {
            EmployeeId = teacherEmployee.Id,
            Qualification = "M.Sc. in Mathematics",
            Specialization = "Algebra"
        };
        context.Teachers.Add(teacher);

        // --- Link demo Student account to a Student profile -----------------------
        var studentUser = await context.Users.FirstAsync(u => u.Username == "student.demo");

        var student = new Student
        {
            AdmissionNumber = "ADM-0001",
            FullName = "Karim Hossain",
            DateOfBirth = new DateTime(2013, 5, 10, 0, 0, 0, DateTimeKind.Utc),
            RollNo = "01",
            AdmissionDate = DateTime.UtcNow.AddMonths(-6),
            Gender = "Male",
            ClassId = schoolClass.Id,
            SectionId = section.Id,
            UserId = studentUser.Id
        };
        context.Students.Add(student);

        await context.SaveChangesAsync();

        // --- One sample published Assignment + one sample Submission -------------
        var assignment = new Domain.Entities.Assignment
        {
            Title = "Chapter 3 — Fractions Worksheet",
            Description = "Solve all 10 questions from Chapter 3 (Fractions) and submit your answers.",
            Deadline = DateTime.UtcNow.AddDays(7),
            MaxMarks = 20,
            Status = AssignmentStatus.Published,
            AllowLateSubmission = true,
            AllowResubmission = true,
            SchoolClassId = schoolClass.Id,
            SectionId = section.Id,
            SubjectId = subject.Id,
            TeacherId = teacher.Id,
            CreatedAt = DateTime.UtcNow
        };
        context.Assignments.Add(assignment);
        await context.SaveChangesAsync();

        var submission = new Submission
        {
            AssignmentId = assignment.Id,
            StudentId = student.Id,
            AnswerText = "1) 3/4  2) 1/2  3) 5/6 ... (sample answer)",
            SubmittedAt = DateTime.UtcNow,
            Status = SubmissionStatus.Submitted,
            CreatedAt = DateTime.UtcNow
        };
        context.Submissions.Add(submission);
        await context.SaveChangesAsync();
    }
}
