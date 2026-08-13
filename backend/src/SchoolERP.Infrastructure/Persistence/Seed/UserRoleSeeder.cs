using Microsoft.EntityFrameworkCore;
using SchoolERP.Domain.Entities;
using SchoolERP.Infrastructure.Persistence.Context;

namespace SchoolERP.Infrastructure.Persistence.Seed;

public static class UserRoleSeeder
{
    public static async Task SeedAsync(SchoolERPDbContext context)
    {
        if (await context.UserRoles.AnyAsync())
            return;

        var adminUser = await context.Users
            .FirstAsync(x => x.Username == "admin");

        var adminRole = await context.Roles
            .FirstAsync(x => x.Name == "Admin");

        context.UserRoles.Add(new UserRole
        {
            UserId = adminUser.Id,
            RoleId = adminRole.Id
        });

        var teacherUser = await context.Users.FirstOrDefaultAsync(x => x.Username == "teacher.demo");
        var teacherRole = await context.Roles.FirstOrDefaultAsync(x => x.Name == "Teacher");
        if (teacherUser is not null && teacherRole is not null)
        {
            context.UserRoles.Add(new UserRole { UserId = teacherUser.Id, RoleId = teacherRole.Id });
        }

        var studentUser = await context.Users.FirstOrDefaultAsync(x => x.Username == "student.demo");
        var studentRole = await context.Roles.FirstOrDefaultAsync(x => x.Name == "Student");
        if (studentUser is not null && studentRole is not null)
        {
            context.UserRoles.Add(new UserRole { UserId = studentUser.Id, RoleId = studentRole.Id });
        }

        await context.SaveChangesAsync();
    }
}