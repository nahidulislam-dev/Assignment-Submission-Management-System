namespace SchoolERP.Domain.Enums;

/// <summary>
/// Lifecycle state of a <see cref="Entities.Submission"/>.
/// Normal flow: Submitted (or Late) -&gt; UnderReview -&gt; Graded.
/// A teacher may send work back with <see cref="ReturnedForRevision"/> if the
/// assignment still allows resubmission before the deadline.
/// </summary>
public enum SubmissionStatus
{
    /// <summary>Student submitted the work before the deadline.</summary>
    Submitted = 1,

    /// <summary>Student submitted the work after the deadline (only possible if the assignment allows late submission).</summary>
    Late = 2,

    /// <summary>Teacher has opened/started reviewing the submission.</summary>
    UnderReview = 3,

    /// <summary>Teacher sent the submission back to the student for revision (only before the deadline).</summary>
    ReturnedForRevision = 4,

    /// <summary>Teacher has assigned marks and feedback; the submission is finalized.</summary>
    Graded = 5
}
