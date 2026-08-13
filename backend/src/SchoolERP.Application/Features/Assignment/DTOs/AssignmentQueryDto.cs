using SchoolERP.Application.Common.Models;
using SchoolERP.Domain.Enums;

namespace SchoolERP.Application.Features.Assignment.DTOs;

/// <summary>
/// Query parameters for listing Assignment records: free-text search over
/// title/description, class/section/subject/teacher/status filtering, paging
/// and sorting.
/// </summary>
public class AssignmentQueryDto : PagedQueryDto
{
    public int? SchoolClassId { get; set; }
    public int? SectionId { get; set; }
    public int? SubjectId { get; set; }

    /// <summary>Restricts results to assignments created by this teacher. Auto-applied server-side when a Teacher calls the API for their own list.</summary>
    public int? TeacherId { get; set; }

    public AssignmentStatus? Status { get; set; }

    /// <summary>Restricts results to assignments whose deadline has not passed yet.</summary>
    public bool? UpcomingOnly { get; set; }
}
