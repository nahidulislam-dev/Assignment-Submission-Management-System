using Microsoft.EntityFrameworkCore;
using SchoolERP.Application.Common.Interfaces.Services;
using SchoolERP.Domain.Entities;
using SchoolERP.Infrastructure.Persistence.Context;

namespace SchoolERP.Infrastructure.Persistence.Seed;

public static class UserSeeder
{
    public static async Task SeedAsync(
        SchoolERPDbContext context,
        IPasswordHasher passwordHasher)
    {
        if (await context.Users.AnyAsync())
            return;

        var admin = new User
        {
            Username = "admin",
            Email = "admin@schoolerp.com",
            PasswordHash = passwordHasher.Hash("Admin@123"),
            IsActive = true
        };

        // Demo Teacher and Student login accounts. Their Employee/Teacher and
        // Student profiles (and the link back to these Users) are created by
        // DemoAcademicDataSeeder, which runs right after this seeder.
        var teacherUser = new User
        {
            Username = "teacher.demo",
            Email = "teacher@schoolerp.com",
            PasswordHash = passwordHasher.Hash("Teacher@123"),
            IsActive = true
        };

        var studentUser = new User
        {
            Username = "student.demo",
            Email = "student@schoolerp.com",
            PasswordHash = passwordHasher.Hash("Student@123"),
            IsActive = true
        };

        context.Users.AddRange(admin, teacherUser, studentUser);

        await context.SaveChangesAsync();
    }
}