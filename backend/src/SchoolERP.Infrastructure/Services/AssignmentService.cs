using AutoMapper;
using SchoolERP.Application.Common.Exceptions;
using SchoolERP.Application.Common.Interfaces;
using SchoolERP.Application.Common.Models;
using SchoolERP.Application.Features.Assignment.DTOs;
using SchoolERP.Application.Features.Assignment.Interfaces;
using SchoolERP.Domain.Enums;

namespace SchoolERP.Infrastructure.Services;

/// <summary>
/// Business logic for Assignment records. Calls the repository (via the Unit
/// of Work), applies business rules (draft/publish workflow, ownership
/// checks, edit locking once submissions exist, and the student-visible
/// listing), and maps entities to/from DTOs using AutoMapper.
/// </summary>
public class AssignmentService : IAssignmentService
{
    private const string AttachmentFolder = "assignments";

    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;
    private readonly IFileService _fileService;

    public AssignmentService(IUnitOfWork unitOfWork, IMapper mapper, IFileService fileService)
    {
        _unitOfWork = unitOfWork;
        _mapper = mapper;
        _fileService = fileService;
    }

    /// <inheritdoc />
    public async Task<PagedResult<AssignmentDto>> GetPagedAsync(AssignmentQueryDto query, CancellationToken cancellationToken = default)
    {
        var (items, totalCount) = await _unitOfWork.AssignmentRepository.GetPagedAsync(
            query.SearchTerm,
            query.SchoolClassId,
            query.SectionId,
            query.SubjectId,
            query.TeacherId,
            query.Status,
            query.UpcomingOnly,
            query.PageNumber,
            query.PageSize,
            query.SortBy,
            query.SortDescending,
            cancellationToken);

        return new PagedResult<AssignmentDto>
        {
            Items = _mapper.Map<IReadOnlyList<AssignmentDto>>(items),
            TotalCount = totalCount,
            PageNumber = query.PageNumber,
            PageSize = query.PageSize
        };
    }

    /// <inheritdoc />
    public async Task<AssignmentDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _unitOfWork.AssignmentRepository.GetByIdWithDetailsAsync(id, cancellationToken);
        return entity is null ? null : _mapper.Map<AssignmentDto>(entity);
    }

    /// <inheritdoc />
    public async Task<AssignmentDto> CreateAsync(int teacherId, CreateAssignmentDto request, CancellationToken cancellationToken = default)
    {
        var entity = _mapper.Map<Domain.Entities.Assignment>(request);
        entity.TeacherId = teacherId;
        entity.Status = AssignmentStatus.Draft;

        if (request.AttachmentFile is not null)
        {
            entity.AttachmentPath = await UploadAsync(request.AttachmentFile, cancellationToken);
        }

        await _unitOfWork.AssignmentRepository.AddAsync(entity, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var created = await _unitOfWork.AssignmentRepository.GetByIdWithDetailsAsync(entity.Id, cancellationToken);
        return _mapper.Map<AssignmentDto>(created);
    }

    /// <inheritdoc />
    public async Task<AssignmentDto> UpdateAsync(int id, int requestingUserId, bool isAdmin, UpdateAssignmentDto request, CancellationToken cancellationToken = default)
    {
        var entity = await _unitOfWork.AssignmentRepository.GetByIdTrackedAsync(id, cancellationToken)
            ?? throw new NotFoundException(nameof(Domain.Entities.Assignment), id);

        EnsureOwnerOrAdmin(entity.TeacherId, requestingUserId, isAdmin);

        var submissionCount = await _unitOfWork.AssignmentRepository.CountSubmissionsAsync(id, cancellationToken);
        if (submissionCount > 0)
        {
            throw new BadRequestException("This assignment already has submissions and can no longer be edited. You may still toggle late/resubmission settings by contacting an Admin.");
        }

        _mapper.Map(request, entity);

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

        _unitOfWork.AssignmentRepository.Update(entity);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var updated = await _unitOfWork.AssignmentRepository.GetByIdWithDetailsAsync(id, cancellationToken);
        return _mapper.Map<AssignmentDto>(updated);
    }

    /// <inheritdoc />
    public async Task<AssignmentDto> PublishAsync(int id, int requestingUserId, bool isAdmin, CancellationToken cancellationToken = default)
    {
        var entity = await _unitOfWork.AssignmentRepository.GetByIdTrackedAsync(id, cancellationToken)
            ?? throw new NotFoundException(nameof(Domain.Entities.Assignment), id);

        EnsureOwnerOrAdmin(entity.TeacherId, requestingUserId, isAdmin);

        if (entity.Status == AssignmentStatus.Published)
        {
            throw new BadRequestException("Assignment is already published.");
        }

        if (entity.Deadline <= DateTime.UtcNow)
        {
            throw new BadRequestException("Cannot publish an assignment whose deadline has already passed. Update the deadline first.");
        }

        entity.Status = AssignmentStatus.Published;
        _unitOfWork.AssignmentRepository.Update(entity);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var updated = await _unitOfWork.AssignmentRepository.GetByIdWithDetailsAsync(id, cancellationToken);
        return _mapper.Map<AssignmentDto>(updated);
    }

    /// <inheritdoc />
    public async Task<AssignmentDto> UnpublishAsync(int id, int requestingUserId, bool isAdmin, CancellationToken cancellationToken = default)
    {
        var entity = await _unitOfWork.AssignmentRepository.GetByIdTrackedAsync(id, cancellationToken)
            ?? throw new NotFoundException(nameof(Domain.Entities.Assignment), id);

        EnsureOwnerOrAdmin(entity.TeacherId, requestingUserId, isAdmin);

        if (entity.Status == AssignmentStatus.Draft)
        {
            throw new BadRequestException("Assignment is already a draft.");
        }

        var submissionCount = await _unitOfWork.AssignmentRepository.CountSubmissionsAsync(id, cancellationToken);
        if (submissionCount > 0)
        {
            throw new BadRequestException("This assignment already has submissions and can no longer be reverted to draft.");
        }

        entity.Status = AssignmentStatus.Draft;
        _unitOfWork.AssignmentRepository.Update(entity);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var updated = await _unitOfWork.AssignmentRepository.GetByIdWithDetailsAsync(id, cancellationToken);
        return _mapper.Map<AssignmentDto>(updated);
    }

    /// <inheritdoc />
    public async Task<IReadOnlyList<AssignmentDto>> GetVisibleToStudentAsync(int studentId, CancellationToken cancellationToken = default)
    {
        var student = await _unitOfWork.StudentRepository.GetByIdAsync(studentId, cancellationToken)
            ?? throw new NotFoundException(nameof(Domain.Entities.Student), studentId);

        var entities = await _unitOfWork.AssignmentRepository.GetVisibleToStudentAsync(student.ClassId, student.SectionId, cancellationToken);
        return _mapper.Map<IReadOnlyList<AssignmentDto>>(entities);
    }

    /// <inheritdoc />
    public async Task DeleteAsync(int id, int requestingUserId, bool isAdmin, CancellationToken cancellationToken = default)
    {
        var entity = await _unitOfWork.AssignmentRepository.GetByIdTrackedAsync(id, cancellationToken)
            ?? throw new NotFoundException(nameof(Domain.Entities.Assignment), id);

        EnsureOwnerOrAdmin(entity.TeacherId, requestingUserId, isAdmin);

        var submissionCount = await _unitOfWork.AssignmentRepository.CountSubmissionsAsync(id, cancellationToken);
        if (submissionCount > 0)
        {
            throw new BadRequestException("This assignment already has submissions and cannot be deleted.");
        }

        _unitOfWork.AssignmentRepository.Delete(entity);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// Enforces that only the teacher who owns the assignment, or an Admin,
    /// may perform a management action on it. Note: <paramref name="requestingUserId"/>
    /// here is already resolved to a Teacher.Id by the controller (see
    /// <c>AssignmentsController</c>), not a raw login User.Id.
    /// </summary>
    private static void EnsureOwnerOrAdmin(int ownerTeacherId, int requestingTeacherId, bool isAdmin)
    {
        if (isAdmin)
            return;

        if (ownerTeacherId != requestingTeacherId)
        {
            throw new ForbiddenException("You may only manage assignments you created.");
        }
    }

    private async Task<string?> UploadAsync(Microsoft.AspNetCore.Http.IFormFile file, CancellationToken cancellationToken)
    {
        return await _fileService.UploadAsync(
            file.OpenReadStream(),
            file.FileName,
            AttachmentFolder,
            file.ContentType,
            file.Length,
            cancellationToken);
    }
}
