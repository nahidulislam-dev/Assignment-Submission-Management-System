using Microsoft.AspNetCore.Http;

namespace SchoolERP.Application.Features.Assignment.DTOs;

/// <summary>
/// Input model for updating an existing Assignment. Does not change the
/// publish state — use the publish/unpublish endpoints for that. Core details
/// (class/subject/deadline/max marks) can only be edited while no submissions
/// exist yet, to avoid invalidating work students already handed in.
/// </summary>
public class UpdateAssignmentDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime Deadline { get; set; }
    public decimal MaxMarks { get; set; }
    public bool AllowLateSubmission { get; set; }
    public bool AllowResubmission { get; set; }

    public int SchoolClassId { get; set; }
    public int? SectionId { get; set; }
    public int SubjectId { get; set; }

    public IFormFile? AttachmentFile { get; set; }
}
