using FluentValidation;
using SchoolERP.Application.Features.Assignment.DTOs;

namespace SchoolERP.Application.Features.Assignment.Validators;

/// <summary>Validation rules for <see cref="CreateAssignmentDto"/>.</summary>
public class CreateAssignmentDtoValidator : AbstractValidator<CreateAssignmentDto>
{
    public CreateAssignmentDtoValidator()
    {
        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("Title is required.")
            .MaximumLength(200);

        RuleFor(x => x.Description)
            .NotEmpty().WithMessage("Description is required.")
            .MaximumLength(4000);

        RuleFor(x => x.Deadline)
            .NotEmpty().WithMessage("Deadline is required.")
            .GreaterThan(DateTime.UtcNow).WithMessage("Deadline must be in the future.");

        RuleFor(x => x.MaxMarks)
            .GreaterThan(0).WithMessage("Max marks must be greater than zero.");

        RuleFor(x => x.SchoolClassId)
            .GreaterThan(0).WithMessage("A class is required.");

        RuleFor(x => x.SubjectId)
            .GreaterThan(0).WithMessage("A subject is required.");
    }
}
