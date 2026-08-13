using FluentValidation;
using SchoolERP.Application.Features.Submission.DTOs;

namespace SchoolERP.Application.Features.Submission.Validators;

/// <summary>Validation rules for <see cref="GradeSubmissionDto"/>.</summary>
public class GradeSubmissionDtoValidator : AbstractValidator<GradeSubmissionDto>
{
    public GradeSubmissionDtoValidator()
    {
        RuleFor(x => x.MarksObtained)
            .GreaterThanOrEqualTo(0).WithMessage("Marks obtained cannot be negative.");

        RuleFor(x => x.Feedback)
            .MaximumLength(4000);
    }
}
