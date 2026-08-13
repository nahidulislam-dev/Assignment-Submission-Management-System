using AutoMapper;
using SchoolERP.Application.Common.Exceptions;
using SchoolERP.Application.Common.Interfaces;
using SchoolERP.Application.Common.Models;
using SchoolERP.Application.Features.Submission.DTOs;
using SchoolERP.Application.Features.Submission.Interfaces;
using SchoolERP.Domain.Enums;

namespace SchoolERP.Infrastructure.Services;

/// <summary>
/// Business logic for Submission records. Calls the repository (via the Unit
/// of Work), and applies the core business rules of the module: a student
/// may submit only to a published assignment they belong to, only once
/// (further attempts are updates), on-time vs late is derived from the
/// assignment deadline, resubmission before the deadline is allowed only
/// when the assignment permits it and the submission has not been graded
/// yet, and grading/status changes are restricted to the owning teacher.
/// </summary>
public class SubmissionService : ISubmissionService
{
    private const string AttachmentFolder = "submissions";

    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;
    private readonly IFileService _fileService;

    public SubmissionService(IUnitOfWork unitOfWork, IMapper mapper, IFileService fileService)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
        _fileService = fileService;
    }

    /// <inheritdoc />
    public async Task<PagedResult<SubmissionDto>> GetPagedAsync(SubmissionQueryDto query, CancellationToken cancellationToken = default)
    {
        var (items, totalCount) = await _unitOfWork.SubmissionRepository.GetPagedAsync(
            query.AssignmentId,
            query.StudentId,
            query.Status,
            query.TeacherId,
            query.PageNumber,
            query.PageSize,
            query.SortBy,
            query.SortDescending,
            cancellationToken);

        return new PagedResult<SubmissionDto>
        {
            Items = _mapper.Map<IReadOnlyList<SubmissionDto>>(items),
            TotalCount = totalCount,
            PageNumber = query.PageNumber,
            PageSize = query.PageSize
        };
    }

    /// <inheritdoc />
    public async Task<SubmissionDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _unitOfWork.SubmissionRepository.GetByIdWithDetailsAsync(id, cancellationToken);
        return entity is null ? null : _mapper.Map<SubmissionDto>(entity);
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<SubmissionDto>> GetByStudentAsync(int studentId, CancellationToken cancellationToken = default)
    {
        var entities = await _unitOfWork.SubmissionRepository.GetByStudentAsync(studentId, cancellationToken);
        return _mapper.Map<IReadOnlyList<SubmissionDto>>(entities);
    }

    /// <inheritdoc />
    public async Task<SubmissionDto> CreateAsync(int studentId, CreateSubmissionDto request, CancellationToken cancellationToken = default)
    {
        var assignment = await _unitOfWork.AssignmentRepository.GetByIdAsync(request.AssignmentId, cancellationToken)
            ?? throw new NotFoundException(nameof(Domain.Entities.Assignment), request.AssignmentId);

        if (assignment.Status != AssignmentStatus.Published)
        {
            throw new BadRequestException("This assignment is not published yet.");
        }

        var student = await _unitOfWork.StudentRepository.GetByIdAsync(studentId, cancellationToken)
            ?? throw new NotFoundException(nameof(Domain.Entities.Student), studentId);

        var belongsToClass = student.ClassId == assignment.SchoolClassId &&
            (assignment.SectionId == null || assignment.SectionId == student.SectionId);
        if (!belongsToClass)
        {
            throw new ForbiddenException("This assignment is not assigned to your class/section.");
        }

        var existing = await _unitOfWork.SubmissionRepository.GetByAssignmentAndStudentAsync(request.AssignmentId, studentId, cancellationToken);
        if (existing is not null)
        {
            throw new BadRequestException("You have already submitted this assignment. Use update instead.");
        }

        var now = DateTime.UtcNow;
        var isLate = now > assignment.Deadline;

        if (isLate && !assignment.AllowLateSubmission)
        {
            throw new BadRequestException("The deadline for this assignment has passed and late submission is not allowed.");
        }

        var entity = new Domain.Entities.Submission
        {
            AssignmentId = request.AssignmentId,
            StudentId = studentId,
            AnswerText = request.AnswerText,
            SubmittedAt = now,
            Status = isLate ? SubmissionStatus.Late : SubmissionStatus.Submitted
        };

        if (request.AttachmentFile is not null)
        {
            entity.AttachmentPath = await _fileService.UploadAsync(
                request.AttachmentFile.OpenReadStream(),
                request.AttachmentFile.FileName,
                AttachmentFolder,
                request.AttachmentFile.ContentType,
                request.AttachmentFile.Length,
                cancellationToken);
        }

        await _unitOfWork.SubmissionRepository.AddAsync(entity, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var created = await _unitOfWork.SubmissionRepository.GetByIdWithDetailsAsync(entity.Id, cancellationToken);
        return _mapper.Map<SubmissionDto>(created);
    }

    /// <inheritdoc />
    public async Task<SubmissionDto> UpdateAsync(int id, int studentId, UpdateSubmissionDto request, CancellationToken cancellationToken = default)
    {
        var entity = await _unitOfWork.SubmissionRepository.GetByIdWithDetailsAsync(id, cancellationToken)
            ?? throw new NotFoundException(nameof(Domain.Entities.Submission), id);

        if (entity.StudentId != studentId)
        {
            throw new ForbiddenException("You may only update your own submission.");
        }

        if (entity.Status == SubmissionStatus.Graded)
        {
            throw new BadRequestException("This submission has already been graded and can no longer be changed.");
        }

        if (!entity.Assignment.AllowResubmission)
        {
            throw new BadRequestException("This assignment does not allow resubmission.");
        }

        var now = DateTime.UtcNow;
        if (now > entity.Assignment.Deadline)
        {
            throw new BadRequestException("The deadline has passed; this submission can no longer be updated.");
        }

        if (!string.IsNullOrWhiteSpace(request.AnswerText))
        {
            entity.AnswerText = request.AnswerText;
        }

        if (request.AttachmentFile is not null)
        {
            entity.AttachmentPath = await _fileService.ReplaceAsync(
                request.AttachmentFile.OpenReadStream(),
                entity.AttachmentPath,
                request.AttachmentFile.FileName,
                AttachmentFolder,
                request.AttachmentFile.ContentType,
                request.AttachmentFile.Length,
                cancellationToken);
        }

        entity.SubmittedAt = now;
        entity.Status = SubmissionStatus.Submitted;

        _unitOfWork.SubmissionRepository.Update(entity);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var updated = await _unitOfWork.SubmissionRepository.GetByIdWithDetailsAsync(id, cancellationToken);
        return _mapper.Map<SubmissionDto>(updated);
    }

    /// <inheritdoc />
    public async Task<SubmissionDto> GradeAsync(int id, int requestingUserId, bool isAdmin, GradeSubmissionDto request, CancellationToken cancellationToken = default)
    {
        var entity = await _unitOfWork.SubmissionRepository.GetByIdWithDetailsAsync(id, cancellationToken)
            ?? throw new NotFoundException(nameof(Domain.Entities.Submission), id);

        EnsureOwnerOrAdmin(entity.Assignment.TeacherId, requestingUserId, isAdmin);

        if (request.MarksObtained > entity.Assignment.MaxMarks)
        {
            throw new BadRequestException($"Marks obtained cannot exceed the assignment's maximum of {entity.Assignment.MaxMarks}.");
        }

        entity.MarksObtained = request.MarksObtained;
        entity.Feedback = request.Feedback;
        entity.Status = SubmissionStatus.Graded;
        entity.GradedBy = requestingUserId;
        entity.GradedAt = DateTime.UtcNow;

        _unitOfWork.SubmissionRepository.Update(entity);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var updated = await _unitOfWork.SubmissionRepository.GetByIdWithDetailsAsync(id, cancellationToken);
        return _mapper.Map<SubmissionDto>(updated);
    }

    /// <inheritdoc />
    public async Task<SubmissionDto> ChangeStatusAsync(int id, int requestingUserId, bool isAdmin, ChangeSubmissionStatusDto request, CancellationToken cancellationToken = default)
    {
        var entity = await _unitOfWork.SubmissionRepository.GetByIdWithDetailsAsync(id, cancellationToken)
            ?? throw new NotFoundException(nameof(Domain.Entities.Submission), id);

        EnsureOwnerOrAdmin(entity.Assignment.TeacherId, requestingUserId, isAdmin);

        if (request.Status == SubmissionStatus.ReturnedForRevision && DateTime.UtcNow > entity.Assignment.Deadline)
        {
            throw new BadRequestException("Cannot return a submission for revision after the assignment's deadline has passed.");
        }

        entity.Status = request.Status;
        _unitOfWork.SubmissionRepository.Update(entity);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var updated = await _unitOfWork.SubmissionRepository.GetByIdWithDetailsAsync(id, cancellationToken);
        return _mapper.Map<SubmissionDto>(updated);
    }

    /// <summary>
    /// Enforces that only the teacher who owns the parent assignment, or an
    /// Admin, may grade/manage a submission's status. Note:
    /// <paramref name="requestingUserId"/> here is already resolved to a
    /// Teacher.Id by the controller (see <c>SubmissionsController</c>).
    /// </summary>
    private static void EnsureOwnerOrAdmin(int ownerTeacherId, int requestingTeacherId, bool isAdmin)
    {
        if (isAdmin)
            return;

        if (ownerTeacherId != requestingTeacherId)
        {
            throw new ForbiddenException("You may only grade or manage submissions for assignments you created.");
        }
    }
}
