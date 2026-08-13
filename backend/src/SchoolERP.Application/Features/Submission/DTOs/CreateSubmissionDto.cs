using Microsoft.AspNetCore.Http;

namespace SchoolERP.Application.Features.Submission.DTOs;

/// <summary>
/// Input model for a student submitting their answer to an assignment.
/// The student is taken from the authenticated user, not from this payload.
/// </summary>
public class CreateSubmissionDto
{
    public int AssignmentId { get; set; }
    public string? AnswerText { get; set; }
    public IFormFile? AttachmentFile { get; set; }
}
