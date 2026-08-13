using Microsoft.AspNetCore.Mvc;
using Moq;
using SchoolERP.Api.Controllers;
using SchoolERP.Application.Common.Interfaces;
using SchoolERP.Application.Common.Interfaces.Services;
using SchoolERP.Application.Features.Assignment.DTOs;
using SchoolERP.Application.Features.Assignment.Interfaces;
using SchoolERP.Application.Features.Student.Interfaces;
using SchoolERP.Application.Features.Teacher.Interfaces;
using SchoolERP.Domain.Enums;

namespace SchoolERP.Api.Tests.Controllers;

/// <summary>
/// Covers the ownership/visibility scoping on <c>GET /api/assignments/{id}</c>.
/// A Teacher or Student calling this endpoint must be restricted server-side
/// to assignments they actually own or that are visible to their class,
/// regardless of what id they ask for directly (e.g. via Swagger or a raw
/// API call, bypassing the frontend's own filtered navigation).
/// </summary>
public class AssignmentsControllerTests
{
    private readonly Mock<IAssignmentService> _assignmentService = new();
    private readonly Mock<ICurrentUserService> _currentUserService = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();
    private readonly Mock<ITeacherRepository> _teacherRepository = new();
    private readonly Mock<IStudentRepository> _studentRepository = new();
    private readonly AssignmentsController _sut;

    public AssignmentsControllerTests()
    {
        _unitOfWork.SetupGet(u => u.TeacherRepository).Returns(_teacherRepository.Object);
        _unitOfWork.SetupGet(u => u.StudentRepository).Returns(_studentRepository.Object);

        _sut = new AssignmentsController(
            _assignmentService.Object,
            _currentUserService.Object,
            _unitOfWork.Object);
    }

    private static AssignmentDto BuildAssignmentDto(
        int id = 1,
        int teacherId = 1,
        int schoolClassId = 1,
        int? sectionId = null,
        AssignmentStatus status = AssignmentStatus.Published) => new()
    {
        Id = id,
        Title = "Essay 1",
        Description = "Write an essay.",
        TeacherId = teacherId,
        SchoolClassId = schoolClassId,
        SectionId = sectionId,
        Status = status,
        SubjectId = 1
    };

    private void SetupUser(int userId, params string[] roles)
    {
        _currentUserService.SetupGet(c => c.UserId).Returns(userId);
        _currentUserService.SetupGet(c => c.Roles).Returns(roles);
    }

    [Fact]
    public async Task GetById_ReturnsForbidden_WhenTeacherRequestsAnotherTeachersAssignment()
    {
        var assignment = BuildAssignmentDto(id: 1, teacherId: 99);
        _assignmentService.Setup(s => s.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        SetupUser(userId: 5, "Teacher");
        _teacherRepository.Setup(r => r.GetByUserIdAsync(5, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Domain.Entities.Teacher { Id = 7, EmployeeId = 1 });

        var result = await _sut.GetById(1, CancellationToken.None);

        Assert.IsType<ForbidResult>(result.Result);
    }

    [Fact]
    public async Task GetById_ReturnsOk_WhenTeacherRequestsOwnAssignment()
    {
        var assignment = BuildAssignmentDto(id: 1, teacherId: 7);
        _assignmentService.Setup(s => s.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        SetupUser(userId: 5, "Teacher");
        _teacherRepository.Setup(r => r.GetByUserIdAsync(5, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Domain.Entities.Teacher { Id = 7, EmployeeId = 1 });

        var result = await _sut.GetById(1, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(assignment, ok.Value);
    }

    [Fact]
    public async Task GetById_ReturnsForbidden_WhenStudentRequestsAssignmentOutsideTheirClass()
    {
        var assignment = BuildAssignmentDto(id: 1, schoolClassId: 2, status: AssignmentStatus.Published);
        _assignmentService.Setup(s => s.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        SetupUser(userId: 10, "Student");
        _studentRepository.Setup(r => r.GetByUserIdAsync(10, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Domain.Entities.Student { Id = 20, ClassId = 1, SectionId = 1, RollNo = "01" });
        _studentRepository.Setup(r => r.GetByIdAsync(20, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Domain.Entities.Student { Id = 20, ClassId = 1, SectionId = 1, RollNo = "01" });

        var result = await _sut.GetById(1, CancellationToken.None);

        Assert.IsType<ForbidResult>(result.Result);
    }

    [Fact]
    public async Task GetById_ReturnsForbidden_WhenStudentRequestsUnpublishedAssignmentInTheirOwnClass()
    {
        // Even for their own class, a Student must not be able to peek at a
        // Draft assignment by guessing/incrementing the id.
        var assignment = BuildAssignmentDto(id: 1, schoolClassId: 1, status: AssignmentStatus.Draft);
        _assignmentService.Setup(s => s.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        SetupUser(userId: 10, "Student");
        _studentRepository.Setup(r => r.GetByUserIdAsync(10, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Domain.Entities.Student { Id = 20, ClassId = 1, SectionId = 1, RollNo = "01" });
        _studentRepository.Setup(r => r.GetByIdAsync(20, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Domain.Entities.Student { Id = 20, ClassId = 1, SectionId = 1, RollNo = "01" });

        var result = await _sut.GetById(1, CancellationToken.None);

        Assert.IsType<ForbidResult>(result.Result);
    }

    [Fact]
    public async Task GetById_ReturnsOk_WhenStudentRequestsPublishedAssignmentInTheirOwnClass()
    {
        var assignment = BuildAssignmentDto(id: 1, schoolClassId: 1, sectionId: 1, status: AssignmentStatus.Published);
        _assignmentService.Setup(s => s.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        SetupUser(userId: 10, "Student");
        _studentRepository.Setup(r => r.GetByUserIdAsync(10, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Domain.Entities.Student { Id = 20, ClassId = 1, SectionId = 1, RollNo = "01" });
        _studentRepository.Setup(r => r.GetByIdAsync(20, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Domain.Entities.Student { Id = 20, ClassId = 1, SectionId = 1, RollNo = "01" });

        var result = await _sut.GetById(1, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(assignment, ok.Value);
    }

    [Fact]
    public async Task GetById_ReturnsOk_WhenAdminRequestsAnyAssignment()
    {
        var assignment = BuildAssignmentDto(id: 1, teacherId: 99, schoolClassId: 5, status: AssignmentStatus.Draft);
        _assignmentService.Setup(s => s.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);

        SetupUser(userId: 1, "Admin");

        var result = await _sut.GetById(1, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(assignment, ok.Value);
    }

    [Fact]
    public async Task GetById_ReturnsNotFound_WhenAssignmentDoesNotExist()
    {
        _assignmentService.Setup(s => s.GetByIdAsync(404, It.IsAny<CancellationToken>()))
            .ReturnsAsync((AssignmentDto?)null);

        SetupUser(userId: 1, "Admin");

        var result = await _sut.GetById(404, CancellationToken.None);

        Assert.IsType<NotFoundResult>(result.Result);
    }
}
