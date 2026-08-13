using SchoolERP.Domain.Common;
using SchoolERP.Domain.Enums;

namespace SchoolERP.Domain.Entities;

/// <summary>
/// Represents a piece of work a teacher assigns to a specific class/section and
/// subject. Students belonging to that class/section can view it once
/// published and submit their work through a <see cref="Submission"/>.
/// </summary>
public class Assignment : BaseEntity
{
    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    /// <summary>Deadline for on-time submission (UTC).</summary>
    public DateTime Deadline { get; set; }

    /// <summary>Maximum marks a student can score on this assignment.</summary>
    public decimal MaxMarks { get; set; }

    /// <summary>Current lifecycle state. See <see cref="AssignmentStatus"/>.</summary>
    public AssignmentStatus Status { get; set; } = AssignmentStatus.Draft;

    /// <summary>Whether a student may still submit/resubmit after the deadline (flagged as Late).</summary>
    public bool AllowLateSubmission { get; set; } = false;

    /// <summary>Whether a student may update their submission before the deadline.</summary>
    public bool AllowResubmission { get; set; } = true;

    /// <summary>Relative storage path of an optional attachment (question sheet, instructions, etc.).</summary>
    public string? AttachmentPath { get; set; }

    public int SchoolClassId { get; set; }
    public SchoolClass SchoolClass { get; set; } = null!;

    public int? SectionId { get; set; }
    public Section? Section { get; set; }

    public int SubjectId { get; set; }
    public Subject Subject { get; set; } = null!;

    /// <summary>The teacher who created this assignment.</summary>
    public int TeacherId { get; set; }
    public Teacher Teacher { get; set; } = null!;

    public ICollection<Submission> Submissions { get; set; } = new List<Submission>();
}
