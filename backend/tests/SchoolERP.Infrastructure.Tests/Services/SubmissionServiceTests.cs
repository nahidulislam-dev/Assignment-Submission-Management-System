using AutoMapper;
using Moq;
using SchoolERP.Application.Common.Exceptions;
using SchoolERP.Application.Common.Interfaces;
using SchoolERP.Application.Features.Assignment.Interfaces;
using SchoolERP.Application.Features.Submission.DTOs;
using SchoolERP.Application.Features.Submission.Interfaces;
using SchoolERP.Domain.Entities;
using SchoolERP.Domain.Enums;
using SchoolERP.Infrastructure.Services;

namespace SchoolERP.Infrastructure.Tests.Services;

/// <summary>
/// Covers the core business rules of the Submission workflow: deadline/late
/// handling, resubmission rules, grading bounds, and teacher ownership
/// checks. Dependencies are mocked so no real database is required.
/// </summary>
public class SubmissionServiceTests
{
    private readonly Mock<IUnitOfWork> _unitOfWork = new();
    private readonly Mock<IAssignmentRepository> _assignmentRepository = new();
    private readonly Mock<ISubmissionRepository> _submissionRepository = new();
    private readonly Mock<IMapper> _mapper = new();
    private readonly Mock<IFileService> _fileService = new();
    private readonly SubmissionService _sut;

    public SubmissionServiceTests()
    {
        _unitOfWork.SetupGet(u => u.AssignmentRepository).Returns(_assignmentRepository.Object);
        _unitOfWork.SetupGet(u => u.SubmissionRepository).Returns(_submissionRepository.Object);
        _mapper.Setup(m => m.Map<SubmissionDto>(It.IsAny<Submission>())).Returns(new SubmissionDto());

        _sut = new SubmissionService(_unitOfWork.Object, _mapper.Object, _fileService.Object);
    }

    private static Domain.Entities.Assignment BuildAssignment(
        int id = 1,
        DateTime? deadline = null,
        bool allowLate = false,
        bool allowResubmission = true,
        decimal maxMarks = 100,
        int teacherId = 1,
        int schoolClassId = 1,
        int? sectionId = null) => new()
    {
        Id = id,
        Title = "Essay 1",
        Description = "Write an essay.",
        Deadline = deadline ?? DateTime.UtcNow.AddDays(1),
        MaxMarks = maxMarks,
        Status = AssignmentStatus.Published,
        AllowLateSubmission = allowLate,
        AllowResubmission = allowResubmission,
        TeacherId = teacherId,
        SchoolClassId = schoolClassId,
        SectionId = sectionId,
        SubjectId = 1
    };

    private static Student BuildStudent(int id = 10, int classId = 1, int sectionId = 1) => new()
    {
        Id = id,
        FullName = "Test Student",
        RollNo = "01",
        ClassId = classId,
        SectionId = sectionId
    };

    [Fact]
    public async Task CreateAsync_ThrowsBadRequest_WhenPastDeadlineAndLateNotAllowed()
    {
        // Arrange: deadline already passed, assignment does not allow late submission.
        var assignment = BuildAssignment(deadline: DateTime.UtcNow.AddDays(-1), allowLate: false);
        var student = BuildStudent();

        _assignmentRepository.Setup(r => r.GetByIdAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);
        _unitOfWork.Setup(u => u.StudentRepository.GetByIdAsync(student.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(student);
        _submissionRepository.Setup(r => r.GetByAssignmentAndStudentAsync(assignment.Id, student.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Submission?)null);

        var request = new CreateSubmissionDto { AssignmentId = assignment.Id, AnswerText = "My answer" };

        // Act & Assert
        await Assert.ThrowsAsync<BadRequestException>(() => _sut.CreateAsync(student.Id, request));
    }

    [Fact]
    public async Task CreateAsync_MarksLate_WhenPastDeadlineButLateAllowed()
    {
        // Arrange: deadline already passed, but the assignment explicitly allows late submission.
        var assignment = BuildAssignment(deadline: DateTime.UtcNow.AddHours(-1), allowLate: true);
        var student = BuildStudent();
        Submission? captured = null;

        _assignmentRepository.Setup(r => r.GetByIdAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);
        _unitOfWork.Setup(u => u.StudentRepository.GetByIdAsync(student.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(student);
        _submissionRepository.Setup(r => r.GetByAssignmentAndStudentAsync(assignment.Id, student.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Submission?)null);
        _submissionRepository.Setup(r => r.AddAsync(It.IsAny<Submission>(), It.IsAny<CancellationToken>()))
            .Callback<Submission, CancellationToken>((s, _) => captured = s)
            .ReturnsAsync((Submission s, CancellationToken _) => s);
        _submissionRepository.Setup(r => r.GetByIdWithDetailsAsync(It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(() => captured);

        var request = new CreateSubmissionDto { AssignmentId = assignment.Id, AnswerText = "Late but allowed" };

        // Act
        await _sut.CreateAsync(student.Id, request);

        // Assert
        Assert.NotNull(captured);
        Assert.Equal(SubmissionStatus.Late, captured!.Status);
    }

    [Fact]
    public async Task CreateAsync_ThrowsForbidden_WhenStudentNotInAssignmentClass()
    {
        // Arrange: student belongs to a different class than the assignment targets.
        var assignment = BuildAssignment(schoolClassId: 1);
        var student = BuildStudent(classId: 2);

        _assignmentRepository.Setup(r => r.GetByIdAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);
        _unitOfWork.Setup(u => u.StudentRepository.GetByIdAsync(student.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(student);

        var request = new CreateSubmissionDto { AssignmentId = assignment.Id, AnswerText = "Answer" };

        await Assert.ThrowsAsync<ForbiddenException>(() => _sut.CreateAsync(student.Id, request));
    }

    [Fact]
    public async Task CreateAsync_ThrowsBadRequest_WhenAlreadySubmitted()
    {
        var assignment = BuildAssignment();
        var student = BuildStudent();
        var existing = new Submission { Id = 5, AssignmentId = assignment.Id, StudentId = student.Id, Assignment = assignment, Student = student };

        _assignmentRepository.Setup(r => r.GetByIdAsync(assignment.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(assignment);
        _unitOfWork.Setup(u => u.StudentRepository.GetByIdAsync(student.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(student);
        _submissionRepository.Setup(r => r.GetByAssignmentAndStudentAsync(assignment.Id, student.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(existing);

        var request = new CreateSubmissionDto { AssignmentId = assignment.Id, AnswerText = "Answer" };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.CreateAsync(student.Id, request));
    }

    [Fact]
    public async Task UpdateAsync_ThrowsBadRequest_WhenPastDeadline()
    {
        var assignment = BuildAssignment(deadline: DateTime.UtcNow.AddHours(-1), allowResubmission: true);
        var submission = new Submission
        {
            Id = 5,
            AssignmentId = assignment.Id,
            StudentId = 10,
            Assignment = assignment,
            Status = SubmissionStatus.Submitted
        };

        _submissionRepository.Setup(r => r.GetByIdWithDetailsAsync(submission.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(submission);

        var request = new UpdateSubmissionDto { AnswerText = "Updated answer" };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.UpdateAsync(submission.Id, 10, request));
    }

    [Fact]
    public async Task UpdateAsync_ThrowsBadRequest_WhenAlreadyGraded()
    {
        var assignment = BuildAssignment();
        var submission = new Submission
        {
            Id = 5,
            AssignmentId = assignment.Id,
            StudentId = 10,
            Assignment = assignment,
            Status = SubmissionStatus.Graded
        };

        _submissionRepository.Setup(r => r.GetByIdWithDetailsAsync(submission.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(submission);

        var request = new UpdateSubmissionDto { AnswerText = "Trying to change a graded submission" };

        await Assert.ThrowsAsync<BadRequestException>(() => _sut.UpdateAsync(submission.Id, 10, request));
    }

    [Fact]
    public async Task UpdateAsync_ThrowsForbidden_WhenNotOwningStudent()
    {
        var assignment = BuildAssignment();
        var submission = new Submission
        {
            Id = 5,
            AssignmentId = assignment.Id,
            StudentId = 10,
            Assignment = assignment,
            Status = SubmissionStatus.Submitted
        };

        _submissionRepository.Setup(r => r.GetByIdWithDetailsAsync(submission.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(submission);

        var request = new UpdateSubmissionDto { AnswerText = "Not mine" };

        // studentId 99 is not the owner (10)
        await Assert.ThrowsAsync<ForbiddenException>(() => _sut.UpdateAsync(submission.Id, 99, request));
    }

    [Fact]
    public async Task GradeAsync_ThrowsBadRequest_WhenMarksExceedMaxMarks()
    {
        var assignment = BuildAssignment(maxMarks: 50, teacherId: 1);
        var submission = new Submission
        {
            Id = 5,
            AssignmentId = assignment.Id,
            StudentId = 10,
            Assignment = assignment,
            Status = SubmissionStatus.Submitted
        };

        _submissionRepository.Setup(r => r.GetByIdWithDetailsAsync(submission.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(submission);

        var request = new GradeSubmissionDto { MarksObtained = 75, Feedback = "Great work" };

        await Assert.ThrowsAsync<BadRequestException>(
            () => _sut.GradeAsync(submission.Id, requestingUserId: 1, isAdmin: false, request));
    }

    [Fact]
    public async Task GradeAsync_ThrowsForbidden_WhenNotOwningTeacher()
    {
        var assignment = BuildAssignment(maxMarks: 100, teacherId: 1);
        var submission = new Submission
        {
            Id = 5,
            AssignmentId = assignment.Id,
            StudentId = 10,
            Assignment = assignment,
            Status = SubmissionStatus.Submitted
        };

        _submissionRepository.Setup(r => r.GetByIdWithDetailsAsync(submission.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(submission);

        var request = new GradeSubmissionDto { MarksObtained = 40, Feedback = "Good" };

        // requesting teacher (2) does not own this assignment (owned by teacher 1)
        await Assert.ThrowsAsync<ForbiddenException>(
            () => _sut.GradeAsync(submission.Id, requestingUserId: 2, isAdmin: false, request));
    }

    [Fact]
    public async Task GradeAsync_Succeeds_WhenAdminGradesAnyTeachersSubmission()
    {
        var assignment = BuildAssignment(maxMarks: 100, teacherId: 1);
        var submission = new Submission
        {
            Id = 5,
            AssignmentId = assignment.Id,
            StudentId = 10,
            Assignment = assignment,
            Status = SubmissionStatus.Submitted
        };

        _submissionRepository.Setup(r => r.GetByIdWithDetailsAsync(submission.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(submission);

        var request = new GradeSubmissionDto { MarksObtained = 90, Feedback = "Excellent" };

        // Admin (isAdmin: true) can grade regardless of the requestingUserId / ownership.
        await _sut.GradeAsync(submission.Id, requestingUserId: 999, isAdmin: true, request);

        Assert.Equal(SubmissionStatus.Graded, submission.Status);
        Assert.Equal(90, submission.MarksObtained);
        _submissionRepository.Verify(r => r.Update(submission), Times.Once);
    }
}
