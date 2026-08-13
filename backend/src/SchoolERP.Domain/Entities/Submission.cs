using SchoolERP.Domain.Common;
using SchoolERP.Domain.Enums;

namespace SchoolERP.Domain.Entities;

/// <summary>
/// Represents one student's answer/work for a given <see cref="Assignment"/>.
/// A student has at most one submission per assignment; updates before the
/// deadline (when allowed) overwrite the same record rather than creating a
/// new one, so submission history stays simple.
/// </summary>
public class Submission : BaseEntity
{
    public int AssignmentId { get; set; }
    public Assignment Assignment { get; set; } = null!;

    public int StudentId { get; set; }
    public Student Student { get; set; } = null!;

    /// <summary>The student's free-text answer.</summary>
    public string? AnswerText { get; set; }

    /// <summary>Relative storage path of the student's uploaded file, if any.</summary>
    public string? AttachmentPath { get; set; }

    /// <summary>UTC timestamp the submission (or latest resubmission) was made.</summary>
    public DateTime SubmittedAt { get; set; }

    /// <summary>Current lifecycle state. See <see cref="SubmissionStatus"/>.</summary>
    public SubmissionStatus Status { get; set; } = SubmissionStatus.Submitted;

    /// <summary>Marks awarded by the teacher. Null until graded.</summary>
    public decimal? MarksObtained { get; set; }

    /// <summary>Teacher's written feedback. Null until graded.</summary>
    public string? Feedback { get; set; }

    /// <summary>Id of the teacher (User id) who graded this submission.</summary>
    public int? GradedBy { get; set; }

    /// <summary>UTC timestamp the submission was graded.</summary>
    public DateTime? GradedAt { get; set; }
}
