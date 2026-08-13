using SchoolERP.Domain.Enums;

namespace SchoolERP.Application.Features.Assignment.DTOs;

/// <summary>Read model for an Assignment record.</summary>
public class AssignmentDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime Deadline { get; set; }
    public decimal MaxMarks { get; set; }
    public AssignmentStatus Status { get; set; }
    public bool AllowLateSubmission { get; set; }
    public bool AllowResubmission { get; set; }
    public string? AttachmentPath { get; set; }

    public int SchoolClassId { get; set; }
    public string SchoolClassName { get; set; } = string.Empty;

    public int? SectionId { get; set; }
    public string? SectionName { get; set; }

    public int SubjectId { get; set; }
    public string SubjectName { get; set; } = string.Empty;

    public int TeacherId { get; set; }
    public string TeacherName { get; set; } = string.Empty;

    /// <summary>Total number of submissions received so far.</summary>
    public int SubmissionCount { get; set; }

    /// <summary>Whether the deadline has already passed (relative to server UTC time).</summary>
    public bool IsPastDeadline { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
