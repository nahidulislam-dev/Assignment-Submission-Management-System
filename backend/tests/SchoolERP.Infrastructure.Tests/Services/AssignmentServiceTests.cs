using AutoMapper;
using Moq;
using SchoolERP.Application.Common.Exceptions;
using SchoolERP.Application.Common.Interfaces;
using SchoolERP.Application.Features.Assignment.DTOs;
using SchoolERP.Application.Features.Assignment.Interfaces;
using SchoolERP.Domain.Entities;
using SchoolERP.Domain.Enums;
using SchoolERP.Infrastructure.Services;

namespace SchoolERP.Infrastructure.Tests.Services;

/// <summary>
/// Covers the core business rules of the Assignment workflow: the
/// Draft/Publish state machine, the "locked once a submission exists" rule
/// for edit/publish-toggle/delete, and teacher ownership checks. Dependencies
/// are mocked so no real database is required.
/// </summary>
public class AssignmentServiceTests
{
    private readonly Mock<IUnitOfWork> _unitOfWork = new();
    private readonly Mock<IAssignmentRepository> _assignmentRepository = new();
    private readonly Mock<IMapper> _mapper = new();
    private readonly Mock<IFileService> _fileService = new();
    private readonly AssignmentService _sut;

    public AssignmentServiceTests()
    {
        _unitOfWork.SetupGet(u => u.AssignmentRepository).Returns(_assignmentRepository.Object);
        _mapper.Setup(m => m.Map<AssignmentDto>(It.IsAny<Domain.Entities.Assignment>())).Returns(new AssignmentDto());

        _sut = new AssignmentService(_unitOfWork.Object, _mapper.Object, _fileService.Object);
    }

    private static Domain.Entities.Assignment BuildAssignment(
        int id = 1,
        DateTime? deadline = null,
        AssignmentStatus status = AssignmentStatus.Draft,
        int teacherId = 1) => new()
    {
        Id = id,
        Title = "Essay 1",
        Description = "Write an essay.",
        Deadline = deadline ?? DateTime.UtcNow.AddDays(1),
        MaxMarks = 100,
        Status = status,
        AllowLateSubmission = false,
        AllowResubmission = true,
        TeacherId = teacherId,
        SchoolClassId = 1,
        SubjectId = 1
    };

    [Fact]
    public async Task UpdateAsync_ThrowsForbidden_WhenNotOwnerNorAdmin()
    {
        var assignment = BuildAssignment(teacherId: 1);
        _assignmentRepository.Setup(r => r.GetByIdTrackedAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        var request = new UpdateAssignmentDto { Title = "New title", Description = "New description", Deadline = DateTime.UtcNow.AddDays(2), MaxMarks = 100 };

        // requestingUserId 2 does not own this assignment (owned by teacher 1), and is not Admin.
        await Assert.ThrowsAsync<ForbiddenException>(
            () => _sut.UpdateAsync(assignment.Id, requestingUserId: 2, isAdmin: false, request));
    }

    [Fact]
    public async Task UpdateAsync_ThrowsBadRequest_WhenAssignmentAlreadyHasSubmissions()
    {
        var assignment = BuildAssignment(teacherId: 1);
        _assignmentRepository.Setup(r => r.GetByIdTrackedAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);
        _assignmentRepository.Setup(r => r.CountSubmissionsAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(1);

        var request = new UpdateAssignmentDto { Title = "New title", Description = "New description", Deadline = DateTime.UtcNow.AddDays(2), MaxMarks = 100 };

        await Assert.ThrowsAsync<BadRequestException>(
            () => _sut.UpdateAsync(assignment.Id, requestingUserId: 1, isAdmin: false, request));
    }

    [Fact]
    public async Task PublishAsync_ThrowsBadRequest_WhenAlreadyPublished()
    {
        var assignment = BuildAssignment(status: AssignmentStatus.Published);
        _assignmentRepository.Setup(r => r.GetByIdTrackedAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        await Assert.ThrowsAsync<BadRequestException>(
            () => _sut.PublishAsync(assignment.Id, requestingUserId: 1, isAdmin: false));
    }

    [Fact]
    public async Task PublishAsync_ThrowsBadRequest_WhenDeadlineAlreadyPassed()
    {
        var assignment = BuildAssignment(status: AssignmentStatus.Draft, deadline: DateTime.UtcNow.AddHours(-1));
        _assignmentRepository.Setup(r => r.GetByIdTrackedAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        await Assert.ThrowsAsync<BadRequestException>(
            () => _sut.PublishAsync(assignment.Id, requestingUserId: 1, isAdmin: false));
    }

    [Fact]
    public async Task PublishAsync_Succeeds_WhenOwnerPublishesDraftBeforeDeadline()
    {
        var assignment = BuildAssignment(status: AssignmentStatus.Draft, deadline: DateTime.UtcNow.AddDays(1));
        _assignmentRepository.Setup(r => r.GetByIdTrackedAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);
        _assignmentRepository.Setup(r => r.GetByIdWithDetailsAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        await _sut.PublishAsync(assignment.Id, requestingUserId: 1, isAdmin: false);

        Assert.Equal(AssignmentStatus.Published, assignment.Status);
        _assignmentRepository.Verify(r => r.Update(assignment), Times.Once);
    }

    [Fact]
    public async Task PublishAsync_Succeeds_WhenAdminPublishesAnotherTeachersDraft()
    {
        var assignment = BuildAssignment(status: AssignmentStatus.Draft, teacherId: 1, deadline: DateTime.UtcNow.AddDays(1));
        _assignmentRepository.Setup(r => r.GetByIdTrackedAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);
        _assignmentRepository.Setup(r => r.GetByIdWithDetailsAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        // Admin (isAdmin: true) can publish regardless of the requestingUserId / ownership.
        await _sut.PublishAsync(assignment.Id, requestingUserId: 999, isAdmin: true);

        Assert.Equal(AssignmentStatus.Published, assignment.Status);
    }

    [Fact]
    public async Task UnpublishAsync_ThrowsBadRequest_WhenSubmissionsAlreadyExist()
    {
        var assignment = BuildAssignment(status: AssignmentStatus.Published);
        _assignmentRepository.Setup(r => r.GetByIdTrackedAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);
        _assignmentRepository.Setup(r => r.CountSubmissionsAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(1);

        await Assert.ThrowsAsync<BadRequestException>(
            () => _sut.UnpublishAsync(assignment.Id, requestingUserId: 1, isAdmin: false));
    }

    [Fact]
    public async Task DeleteAsync_ThrowsForbidden_WhenNotOwnerNorAdmin()
    {
        var assignment = BuildAssignment(teacherId: 1);
        _assignmentRepository.Setup(r => r.GetByIdTrackedAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        await Assert.ThrowsAsync<ForbiddenException>(
            () => _sut.DeleteAsync(assignment.Id, requestingUserId: 2, isAdmin: false));
    }

    [Fact]
    public async Task DeleteAsync_ThrowsBadRequest_WhenSubmissionsAlreadyExist()
    {
        var assignment = BuildAssignment(teacherId: 1);
        _assignmentRepository.Setup(r => r.GetByIdTrackedAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);
        _assignmentRepository.Setup(r => r.CountSubmissionsAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(2);

        await Assert.ThrowsAsync<BadRequestException>(
            () => _sut.DeleteAsync(assignment.Id, requestingUserId: 1, isAdmin: false));
    }

    [Fact]
    public async Task DeleteAsync_Succeeds_WhenOwnerAndNoSubmissionsExist()
    {
        var assignment = BuildAssignment(teacherId: 1);
        _assignmentRepository.Setup(r => r.GetByIdTrackedAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);
        _assignmentRepository.Setup(r => r.CountSubmissionsAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        await _sut.DeleteAsync(assignment.Id, requestingUserId: 1, isAdmin: false);

        _assignmentRepository.Verify(r => r.Delete(assignment), Times.Once);
    }

    [Fact]
    public async Task GetVisibleToStudentAsync_ThrowsNotFound_WhenStudentDoesNotExist()
    {
        _unitOfWork.Setup(u => u.StudentRepository.GetByIdAsync(42, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Student?)null);

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetVisibleToStudentAsync(42));
    }
}
