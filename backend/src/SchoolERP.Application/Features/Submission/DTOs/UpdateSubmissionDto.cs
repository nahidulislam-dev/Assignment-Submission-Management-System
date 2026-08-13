using Microsoft.AspNetCore.Http;

namespace SchoolERP.Application.Features.Submission.DTOs;

/// <summary>
/// Input model for a student updating their own submission. Only allowed
/// before the deadline and only when the parent assignment has
/// <c>AllowResubmission</c> set, and only while the submission has not
/// already been graded.
/// </summary>
public class UpdateSubmissionDto
{
    public string? AnswerText { get; set; }
    public IFormFile? AttachmentFile { get; set; }
}
