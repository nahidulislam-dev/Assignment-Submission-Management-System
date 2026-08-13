using FluentValidation;
using SchoolERP.Application.Features.Submission.DTOs;

namespace SchoolERP.Application.Features.Submission.Validators;

/// <summary>Validation rules for <see cref="UpdateSubmissionDto"/>.</summary>
public class UpdateSubmissionDtoValidator : AbstractValidator<UpdateSubmissionDto>
{
    public UpdateSubmissionDtoValidator()
    {
        RuleFor(x => x)
            .Must(x => !string.IsNullOrWhiteSpace(x.AnswerText) || x.AttachmentFile is not null)
            .WithMessage("Provide either an answer text or an attachment file.");

        RuleFor(x => x.AnswerText)
            .MaximumLength(8000);
    }
}
