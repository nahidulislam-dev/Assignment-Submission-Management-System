namespace SchoolERP.Domain.Enums;

/// <summary>
/// Lifecycle state of an <see cref="Entities.Assignment"/>.
/// Draft -&gt; Published is the normal flow. A published assignment can be
/// reverted back to Draft (unpublish) as long as no submissions exist yet.
/// See <c>AssignmentService</c> for the exact transition rules enforced.
/// </summary>
public enum AssignmentStatus
{
    /// <summary>Assignment is being prepared. Only visible to Admin/Teacher, fully editable.</summary>
    Draft = 1,

    /// <summary>Assignment has been published and is visible to students of the target class/subject.</summary>
    Published = 2
}
