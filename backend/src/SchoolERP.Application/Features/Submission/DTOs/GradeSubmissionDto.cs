namespace SchoolERP.Application.Features.Submission.DTOs;

/// <summary>Input model for a teacher grading a submission with marks and feedback.</summary>
public class GradeSubmissionDto
{
    public decimal MarksObtained { get; set; }
    public string? Feedback { get; set; }
}
