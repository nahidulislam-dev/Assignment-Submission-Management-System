using SchoolERP.Application.Common.Models;
using SchoolERP.Domain.Enums;

namespace SchoolERP.Application.Features.Submission.DTOs;

/// <summary>Query parameters for listing Submission records for a given assignment (used by a teacher reviewing submissions).</summary>
public class SubmissionQueryDto : PagedQueryDto
{
    public int? AssignmentId { get; set; }
    public int? StudentId { get; set; }
    public SubmissionStatus? Status { get; set; }

    /// <summary>
    /// Restricts results to submissions for assignments owned by this teacher.
    /// Set server-side by the controller for non-Admin callers — never bind
    /// this from the request query string, or a Teacher could pass another
    /// teacher's id and read their submissions.
    /// </summary>
    public int? TeacherId { get; set; }
}
