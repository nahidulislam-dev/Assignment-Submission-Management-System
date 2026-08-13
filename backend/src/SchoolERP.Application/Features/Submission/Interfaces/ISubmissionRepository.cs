using SchoolERP.Application.Common.Interfaces;
using SchoolERP.Domain.Enums;

namespace SchoolERP.Application.Features.Submission.Interfaces;

/// <summary>
/// Repository contract for <see cref="SchoolERP.Domain.Entities.Submission"/> entities.
/// Contains database operations only; all business rules (deadline/late
/// checks, resubmission rules, grading, status transitions) live in
/// <c>ISubmissionService</c>.
/// </summary>
public interface ISubmissionRepository : IGenericRepository<SchoolERP.Domain.Entities.Submission>
{
    /// <summary>Gets a single submission with Assignment/Student navigation properties loaded.</summary>
    Task<SchoolERP.Domain.Entities.Submission?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default);

    /// <summary>Gets the (at most one) submission a given student has made for a given assignment, if any.</summary>
    Task<SchoolERP.Domain.Entities.Submission?> GetByAssignmentAndStudentAsync(
        int assignmentId,
        int studentId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Retrieves a search-filtered, sorted page of submissions (with navigation
    /// properties loaded), along with the total number of matching records
    /// (before paging).
    /// </summary>
    Task<(IReadOnlyList<SchoolERP.Domain.Entities.Submission> Items, int TotalCount)> GetPagedAsync(
        int? assignmentId,
        int? studentId,
        SubmissionStatus? status,
        int? teacherId,
        int pageNumber,
        int pageSize,
        string? sortBy,
        bool sortDescending,
        CancellationToken cancellationToken = default);

    /// <summary>Gets every submission made by a given student, across all assignments, with navigation properties loaded.</summary>
    Task<IReadOnlyList<SchoolERP.Domain.Entities.Submission>> GetByStudentAsync(
        int studentId,
        CancellationToken cancellationToken = default);
}
