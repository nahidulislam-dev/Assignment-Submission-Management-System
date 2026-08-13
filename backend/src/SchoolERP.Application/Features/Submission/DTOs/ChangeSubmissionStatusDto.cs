using SchoolERP.Domain.Enums;

namespace SchoolERP.Application.Features.Submission.DTOs;

/// <summary>Input model for a teacher manually changing a submission's status (e.g. sending it back for revision).</summary>
public class ChangeSubmissionStatusDto
{
    public SubmissionStatus Status { get; set; }
}
