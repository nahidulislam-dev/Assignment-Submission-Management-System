using SchoolERP.Application.Common.Models;
using SchoolERP.Application.Features.Submission.DTOs;

namespace SchoolERP.Application.Features.Submission.Interfaces;

/// <summary>
/// Business/service contract for Submission records. Services return DTOs
/// only and encapsulate all business rules for this feature: one submission
/// per student per assignment, deadline/late-submission enforcement,
/// resubmission rules, ownership checks, and the grading/status workflow.
/// </summary>
public interface ISubmissionService
{
    /// <summary>Retrieves a search-filtered, paged, sorted list of Submission records (teacher reviewing an assignment's submissions).</summary>
    Task<PagedResult<SubmissionDto>> GetPagedAsync(SubmissionQueryDto query, CancellationToken cancellationToken = default);

    /// <summary>Retrieves a single Submission record by id, or null if it does not exist.</summary>
    Task<SubmissionDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default);

    /// <summary>Retrieves every submission made by a given student, across all assignments (their own submission history/status view).</summary>
    Task<IReadOnlyList<SubmissionDto>> GetByStudentAsync(int studentId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Creates a new submission for the given student. Fails if the assignment
    /// is not published, the student is not in the assignment's class/section,
    /// or a submission already exists (use <see cref="UpdateAsync"/> instead).
    /// Marked Late automatically if past the deadline and the assignment
    /// allows late submission; otherwise rejected once the deadline has passed.
    /// </summary>
    Task<SubmissionDto> CreateAsync(int studentId, CreateSubmissionDto request, CancellationToken cancellationToken = default);

    /// <summary>
    /// Updates a student's own existing submission. Only allowed before the
    /// deadline, only while the assignment allows resubmission, and only
    /// while the submission has not already been graded.
    /// </summary>
    Task<SubmissionDto> UpdateAsync(int id, int studentId, UpdateSubmissionDto request, CancellationToken cancellationToken = default);

    /// <summary>Assigns marks and feedback to a submission. Only the owning teacher (or Admin) may grade.</summary>
    Task<SubmissionDto> GradeAsync(int id, int requestingUserId, bool isAdmin, GradeSubmissionDto request, CancellationToken cancellationToken = default);

    /// <summary>Manually changes a submission's status (e.g. returning it for revision). Only the owning teacher (or Admin) may do this.</summary>
    Task<SubmissionDto> ChangeStatusAsync(int id, int requestingUserId, bool isAdmin, ChangeSubmissionStatusDto request, CancellationToken cancellationToken = default);
}
