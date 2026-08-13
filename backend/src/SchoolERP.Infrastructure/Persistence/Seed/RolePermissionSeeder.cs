using Microsoft.EntityFrameworkCore;
using SchoolERP.Domain.Entities;
using SchoolERP.Infrastructure.Persistence.Context;

namespace SchoolERP.Infrastructure.Persistence.Seed;

public static class RolePermissionSeeder
{
    public static async Task SeedAsync(SchoolERPDbContext context)
    {
        if (await context.RolePermissions.AnyAsync())
            return;

        var adminRole = await context.Roles.FirstAsync(r => r.Name == "Admin");
        var teacherRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Teacher");
        var studentRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Student");

        var permissions = await context.Permissions.ToListAsync();

        var rolePermissions = permissions.Select(p => new RolePermission
        {
            RoleId = adminRole.Id,
            PermissionId = p.Id
        }).ToList();

        // Teacher: manage their own assignments and grade submissions.
        var teacherPermissionNames = new[]
        {
            SchoolERP.Domain.Constants.PermissionNames.AssignmentView,
            SchoolERP.Domain.Constants.PermissionNames.AssignmentCreate,
            SchoolERP.Domain.Constants.PermissionNames.AssignmentEdit,
            SchoolERP.Domain.Constants.PermissionNames.AssignmentDelete,
            SchoolERP.Domain.Constants.PermissionNames.AssignmentPublish,
            SchoolERP.Domain.Constants.PermissionNames.SubmissionView,
            SchoolERP.Domain.Constants.PermissionNames.SubmissionGrade,
            SchoolERP.Domain.Constants.PermissionNames.SubmissionManageStatus,
        };

        if (teacherRole is not null)
        {
            rolePermissions.AddRange(permissions
                .Where(p => teacherPermissionNames.Contains(p.Name))
                .Select(p => new RolePermission { RoleId = teacherRole.Id, PermissionId = p.Id }));
        }

        // Student: view assignments assigned to their class and submit/track their own work.
        var studentPermissionNames = new[]
        {
            SchoolERP.Domain.Constants.PermissionNames.AssignmentView,
            SchoolERP.Domain.Constants.PermissionNames.SubmissionView,
            SchoolERP.Domain.Constants.PermissionNames.SubmissionSubmit,
        };

        if (studentRole is not null)
        {
            rolePermissions.AddRange(permissions
                .Where(p => studentPermissionNames.Contains(p.Name))
                .Select(p => new RolePermission { RoleId = studentRole.Id, PermissionId = p.Id }));
        }

        context.RolePermissions.AddRange(rolePermissions);
        await context.SaveChangesAsync();
    }
}