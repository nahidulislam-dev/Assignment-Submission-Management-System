using Microsoft.AspNetCore.Http;

namespace SchoolERP.Application.Features.Assignment.DTOs;

/// <summary>
/// Input model for creating a new Assignment. Always created as Draft;
/// use the dedicated publish endpoint to make it visible to students.
/// The teacher is taken from the authenticated user, not from this payload.
/// </summary>
public class CreateAssignmentDto
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime Deadline { get; set; }
    public decimal MaxMarks { get; set; }
    public bool AllowLateSubmission { get; set; }
    public bool AllowResubmission { get; set; } = true;

    public int SchoolClassId { get; set; }
    public int? SectionId { get; set; }
    public int SubjectId { get; set; }

    /// <summary>Optional attachment (question sheet, instructions, etc.).</summary>
    public IFormFile? AttachmentFile { get; set; }
}
