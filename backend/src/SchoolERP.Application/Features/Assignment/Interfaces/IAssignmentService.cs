using SchoolERP.Application.Common.Models;
using SchoolERP.Application.Features.Assignment.DTOs;

namespace SchoolERP.Application.Features.Assignment.Interfaces;

/// <summary>
/// Business/service contract for Assignment records. Services return DTOs
/// only and encapsulate all business rules for this feature: draft/publish
/// workflow, ownership checks (a teacher only manages their own
/// assignments), edit locking once submissions exist, and the
/// student-visible listing.
/// </summary>
public interface IAssignmentService
{
    /// <summary>Retrieves a search-filtered, paged, sorted list of Assignment records.</summary>
    Task<PagedResult<AssignmentDto>> GetPagedAsync(AssignmentQueryDto query, CancellationToken cancellationToken = default);

    /// <summary>Retrieves a single Assignment record by id, or null if it does not exist.</summary>
    Task<AssignmentDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default);

    /// <summary>
    /// Creates a new Assignment as a Draft, owned by the given teacher (resolved
    /// from the authenticated user). Deadline must be in the future.
    /// </summary>
    Task<AssignmentDto> CreateAsync(int teacherId, CreateAssignmentDto request, CancellationToken cancellationToken = default);

    /// <summary>
    /// Updates an existing Assignment. Core details (class/section/subject/
    /// deadline/max marks) can only change while it has zero submissions.
    /// Only the owning teacher or an Admin may update.
    /// </summary>
    Task<AssignmentDto> UpdateAsync(int id, int requestingUserId, bool isAdmin, UpdateAssignmentDto request, CancellationToken cancellationToken = default);

    /// <summary>Publishes a draft assignment, making it visible to students of its class/section.</summary>
    Task<AssignmentDto> PublishAsync(int id, int requestingUserId, bool isAdmin, CancellationToken cancellationToken = default);

    /// <summary>Reverts a published assignment back to Draft. Only allowed while it has zero submissions.</summary>
    Task<AssignmentDto> UnpublishAsync(int id, int requestingUserId, bool isAdmin, CancellationToken cancellationToken = default);

    /// <summary>Retrieves every published assignment visible to the given student (based on their class/section).</summary>
    Task<IReadOnlyList<AssignmentDto>> GetVisibleToStudentAsync(int studentId, CancellationToken cancellationToken = default);

    /// <summary>Soft-deletes an Assignment. Only allowed while it has zero submissions.</summary>
    Task DeleteAsync(int id, int requestingUserId, bool isAdmin, CancellationToken cancellationToken = default);
}
