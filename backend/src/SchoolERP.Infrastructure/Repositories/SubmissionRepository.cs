using Microsoft.EntityFrameworkCore;
using SchoolERP.Application.Features.Submission.Interfaces;
using SchoolERP.Domain.Entities;
using SchoolERP.Domain.Enums;
using SchoolERP.Infrastructure.Persistence.Context;
using SchoolERP.Infrastructure.Repositories.Common;

namespace SchoolERP.Infrastructure.Repositories;

/// <summary>
/// EF Core (PostgreSQL) repository implementation for <see cref="Submission"/>
/// entities. Contains database queries only — deadline/late checks,
/// resubmission rules, and grading/status transitions live in
/// <c>SubmissionService</c>.
/// </summary>
public class SubmissionRepository : GenericRepository<Submission>, ISubmissionRepository
{
    public SubmissionRepository(SchoolERPDbContext context) : base(context)
    {
    }

    private IQueryable<Submission> WithDetails() =>
        DbSet
            .Include(s => s.Assignment)
            .Include(s => s.Student);

    /// <inheritdoc />
    public async Task<Submission?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default)
        => await WithDetails()
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == id && !s.IsDeleted, cancellationToken);

    /// <inheritdoc />
    public async Task<Submission?> GetByAssignmentAndStudentAsync(
        int assignmentId,
        int studentId,
        CancellationToken cancellationToken = default)
        => await WithDetails()
            .AsNoTracking()
            .FirstOrDefaultAsync(
                s => s.AssignmentId == assignmentId && s.StudentId == studentId && !s.IsDeleted,
                cancellationToken);

    /// <inheritdoc />
    public async Task<(IReadOnlyList<Submission> Items, int TotalCount)> GetPagedAsync(
        int? assignmentId,
        int? studentId,
        SubmissionStatus? status,
        int? teacherId,
        int pageNumber,
        int pageSize,
        string? sortBy,
        bool sortDescending,
        CancellationToken cancellationToken = default)
    {
        var query = DbSet.AsNoTracking().Where(s => !s.IsDeleted);

        if (assignmentId.HasValue) query = query.Where(s => s.AssignmentId == assignmentId.Value);
        if (studentId.HasValue) query = query.Where(s => s.StudentId == studentId.Value);
        if (status.HasValue) query = query.Where(s => s.Status == status.Value);
        // Server-enforced scoping for a Teacher caller — see SubmissionQueryDto.TeacherId.
        if (teacherId.HasValue) query = query.Where(s => s.Assignment.TeacherId == teacherId.Value);

        var totalCount = await query.CountAsync(cancellationToken);

        query = sortBy?.ToLower() switch
        {
            "marksobtained" => sortDescending ? query.OrderByDescending(s => s.MarksObtained) : query.OrderBy(s => s.MarksObtained),
            "status" => sortDescending ? query.OrderByDescending(s => s.Status) : query.OrderBy(s => s.Status),
            _ => sortDescending ? query.OrderByDescending(s => s.SubmittedAt) : query.OrderBy(s => s.SubmittedAt)
        };

        var ids = await query
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(s => s.Id)
            .ToListAsync(cancellationToken);

        var items = await WithDetails()
            .AsNoTracking()
            .Where(s => ids.Contains(s.Id))
            .ToListAsync(cancellationToken);

        var itemsById = items.ToDictionary(s => s.Id);
        var ordered = ids.Where(itemsById.ContainsKey).Select(id => itemsById[id]).ToList();

        return (ordered, totalCount);
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<Submission>> GetByStudentAsync(int studentId, CancellationToken cancellationToken = default)
        => await WithDetails()
            .AsNoTracking()
            .Where(s => s.StudentId == studentId && !s.IsDeleted)
            .OrderByDescending(s => s.SubmittedAt)
            .ToListAsync(cancellationToken);
}
