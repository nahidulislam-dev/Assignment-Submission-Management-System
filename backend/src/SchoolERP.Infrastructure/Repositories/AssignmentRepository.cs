using Microsoft.EntityFrameworkCore;
using SchoolERP.Application.Features.Assignment.Interfaces;
using SchoolERP.Domain.Entities;
using SchoolERP.Domain.Enums;
using SchoolERP.Infrastructure.Persistence.Context;
using SchoolERP.Infrastructure.Repositories.Common;

namespace SchoolERP.Infrastructure.Repositories;

/// <summary>
/// EF Core (PostgreSQL) repository implementation for <see cref="Assignment"/>
/// entities. Contains database queries only — draft/publish transitions and
/// every other business rule live in <c>AssignmentService</c>.
/// </summary>
public class AssignmentRepository : GenericRepository<Assignment>, IAssignmentRepository
{
    public AssignmentRepository(SchoolERPDbContext context) : base(context)
    {
    }

    private IQueryable<Assignment> WithDetails() =>
        DbSet
            .Include(a => a.SchoolClass)
            .Include(a => a.Section)
            .Include(a => a.Subject)
            .Include(a => a.Teacher).ThenInclude(t => t.Employee)
            .Include(a => a.Submissions.Where(s => !s.IsDeleted));

    /// <inheritdoc />
    public async Task<Assignment?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default)
        => await WithDetails()
            .AsSplitQuery()
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken);

    /// <inheritdoc />
    public async Task<(IReadOnlyList<Assignment> Items, int TotalCount)> GetPagedAsync(
        string? searchTerm,
        int? schoolClassId,
        int? sectionId,
        int? subjectId,
        int? teacherId,
        AssignmentStatus? status,
        bool? upcomingOnly,
        int pageNumber,
        int pageSize,
        string? sortBy,
        bool sortDescending,
        CancellationToken cancellationToken = default)
    {
        var query = DbSet.AsNoTracking().Where(a => !a.IsDeleted);

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            query = query.Where(a =>
                EF.Functions.ILike(a.Title, $"%{searchTerm}%") ||
                EF.Functions.ILike(a.Description, $"%{searchTerm}%"));
        }

        if (schoolClassId.HasValue) query = query.Where(a => a.SchoolClassId == schoolClassId.Value);
        if (sectionId.HasValue) query = query.Where(a => a.SectionId == sectionId.Value);
        if (subjectId.HasValue) query = query.Where(a => a.SubjectId == subjectId.Value);
        if (teacherId.HasValue) query = query.Where(a => a.TeacherId == teacherId.Value);
        if (status.HasValue) query = query.Where(a => a.Status == status.Value);
        if (upcomingOnly == true) query = query.Where(a => a.Deadline >= DateTime.UtcNow);

        var totalCount = await query.CountAsync(cancellationToken);

        query = sortBy?.ToLower() switch
        {
            "title" => sortDescending ? query.OrderByDescending(a => a.Title) : query.OrderBy(a => a.Title),
            "maxmarks" => sortDescending ? query.OrderByDescending(a => a.MaxMarks) : query.OrderBy(a => a.MaxMarks),
            "deadline" => sortDescending ? query.OrderByDescending(a => a.Deadline) : query.OrderBy(a => a.Deadline),
            _ => query.OrderByDescending(a => a.CreatedAt)
        };

        var ids = await query
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(a => a.Id)
            .ToListAsync(cancellationToken);

        // Re-query with details/includes for just this page, preserving order.
        var items = await WithDetails()
            .AsSplitQuery()
            .AsNoTracking()
            .Where(a => ids.Contains(a.Id))
            .ToListAsync(cancellationToken);

        var itemsById = items.ToDictionary(a => a.Id);
        var ordered = ids.Where(itemsById.ContainsKey).Select(id => itemsById[id]).ToList();

        return (ordered, totalCount);
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<Assignment>> GetVisibleToStudentAsync(
        int schoolClassId,
        int sectionId,
        CancellationToken cancellationToken = default)
        => await WithDetails()
            .AsSplitQuery()
            .AsNoTracking()
            .Where(a =>
                !a.IsDeleted &&
                a.Status == AssignmentStatus.Published &&
                a.SchoolClassId == schoolClassId &&
                (a.SectionId == null || a.SectionId == sectionId))
            .OrderByDescending(a => a.Deadline)
            .ToListAsync(cancellationToken);

    /// <inheritdoc />
    public async Task<int> CountSubmissionsAsync(int assignmentId, CancellationToken cancellationToken = default)
        => await Context.Set<Submission>()
            .AsNoTracking()
            .Where(s => s.AssignmentId == assignmentId && !s.IsDeleted)
            .CountAsync(cancellationToken);
}
