using SchoolERP.Domain.Enums;

namespace SchoolERP.Application.Features.Submission.DTOs;

/// <summary>Read model for a Submission record.</summary>
public class SubmissionDto
{
    public int Id { get; set; }

    public int AssignmentId { get; set; }
    public string AssignmentTitle { get; set; } = string.Empty;
    public DateTime AssignmentDeadline { get; set; }
    public decimal AssignmentMaxMarks { get; set; }

    public int StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string StudentRollNo { get; set; } = string.Empty;

    public string? AnswerText { get; set; }
    public string? AttachmentPath { get; set; }
    public DateTime SubmittedAt { get; set; }
    public SubmissionStatus Status { get; set; }

    public decimal? MarksObtained { get; set; }
    public string? Feedback { get; set; }
    public DateTime? GradedAt { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
