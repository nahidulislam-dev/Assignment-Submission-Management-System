using SchoolERP.Application.Common.Interfaces;
using SchoolERP.Domain.Enums;

namespace SchoolERP.Application.Features.Assignment.Interfaces;

/// <summary>
/// Repository contract for <see cref="SchoolERP.Domain.Entities.Assignment"/> entities.
/// Contains database operations only; all business rules (draft/publish
/// transitions, edit-lock once submissions exist, etc.) live in
/// <c>IAssignmentService</c>.
/// </summary>
public interface IAssignmentRepository : IGenericRepository<SchoolERP.Domain.Entities.Assignment>
{
    /// <summary>Gets a single assignment with SchoolClass/Section/Subject/Teacher navigation properties loaded.</summary>
    Task<SchoolERP.Domain.Entities.Assignment?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default);

    /// <summary>
    /// Retrieves a search-filtered, sorted page of assignments (with navigation
    /// properties loaded), along with the total number of matching records
    /// (before paging).
    /// </summary>
    Task<(IReadOnlyList<SchoolERP.Domain.Entities.Assignment> Items, int TotalCount)> GetPagedAsync(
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
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Retrieves every published assignment visible to a student in the given
    /// class/section (i.e. assignments targeting that class with either no
    /// specific section or that student's exact section).
    /// </summary>
    Task<IReadOnlyList<SchoolERP.Domain.Entities.Assignment>> GetVisibleToStudentAsync(
        int schoolClassId,
        int sectionId,
        CancellationToken cancellationToken = default);

    /// <summary>Counts how many (non-deleted) submissions exist for the given assignment.</summary>
    Task<int> CountSubmissionsAsync(int assignmentId, CancellationToken cancellationToken = default);
}
