using Microsoft.AspNetCore.Mvc;
using SchoolERP.Api.Authorization;
using SchoolERP.Application.Common.Interfaces;
using SchoolERP.Application.Common.Interfaces.Services;
using SchoolERP.Application.Common.Models;
using SchoolERP.Application.Features.Submission.DTOs;
using SchoolERP.Application.Features.Submission.Interfaces;
using SchoolERP.Domain.Constants;

namespace SchoolERP.Api.Controllers
{
    /// <summary>
    /// Manages submissions: a student submits/updates their own answer to a
    /// published assignment, and a teacher reviews, grades (marks + feedback),
    /// and manages the status of the submissions they received.
    /// </summary>
    [Route("api/[controller]")]
    [ApiController]
    [Produces("application/json")]
    public class SubmissionsController : ControllerBase
    {
        private readonly ISubmissionService _submissionService;
        private readonly ICurrentUserService _currentUserService;
        private readonly IUnitOfWork _unitOfWork;

        public SubmissionsController(
            ISubmissionService submissionService,
            ICurrentUserService currentUserService,
            IUnitOfWork unitOfWork)
        {
            _submissionService = submissionService;
            _currentUserService = currentUserService;
            _unitOfWork = unitOfWork;
        }

        private bool IsAdmin => _currentUserService.Roles.Contains("Admin");

        private async Task<int> ResolveTeacherIdAsync(CancellationToken cancellationToken)
        {
            var userId = _currentUserService.UserId
                ?? throw new UnauthorizedAccessException("No authenticated user.");

            var teacher = await _unitOfWork.TeacherRepository.GetByUserIdAsync(userId, cancellationToken)
                ?? throw new InvalidOperationException("The current account is not linked to a Teacher profile.");

            return teacher.Id;
        }

        private async Task<int> ResolveStudentIdAsync(CancellationToken cancellationToken)
        {
            var userId = _currentUserService.UserId
                ?? throw new UnauthorizedAccessException("No authenticated user.");

            var student = await _unitOfWork.StudentRepository.GetByUserIdAsync(userId, cancellationToken)
                ?? throw new InvalidOperationException("The current account is not linked to a Student profile.");

            return student.Id;
        }

        /// <summary>
        /// Get a search-filtered, paged, sorted list of submissions for a given
        /// assignment (Admin/Teacher review view). Pass <c>assignmentId</c> in
        /// the query to scope to one assignment.
        ///
        /// Non-Admin callers are always re-scoped server-side regardless of
        /// what they pass in the query string: a Teacher can only see
        /// submissions for assignments they own, and a Student can only see
        /// their own submissions.
        /// </summary>
        [HttpGet]
        [PermissionAuthorize(PermissionNames.SubmissionView)]
        [ProducesResponseType(typeof(PagedResult<SubmissionDto>), StatusCodes.Status200OK)]
        public async Task<ActionResult<PagedResult<SubmissionDto>>> GetPaged(
            [FromQuery] SubmissionQueryDto query,
            CancellationToken cancellationToken)
        {
            if (!IsAdmin)
            {
                if (_currentUserService.Roles.Contains("Teacher"))
                {
                    query.TeacherId = await ResolveTeacherIdAsync(cancellationToken);
                }
                else if (_currentUserService.Roles.Contains("Student"))
                {
                    query.StudentId = await ResolveStudentIdAsync(cancellationToken);
                }
                else
                {
                    // No recognized scoping role — deny rather than fall through to an unscoped query.
                    return Forbid();
                }
            }

            var result = await _submissionService.GetPagedAsync(query, cancellationToken);
            return Ok(result);
        }

        /// <summary>Get every submission the currently authenticated student has made, across all assignments (their own status/history view).</summary>
        [HttpGet("my")]
        [PermissionAuthorize(PermissionNames.SubmissionView)]
        [ProducesResponseType(typeof(IReadOnlyList<SubmissionDto>), StatusCodes.Status200OK)]
        public async Task<ActionResult<IReadOnlyList<SubmissionDto>>> GetMySubmissions(CancellationToken cancellationToken)
        {
            var studentId = await ResolveStudentIdAsync(cancellationToken);
            var result = await _submissionService.GetByStudentAsync(studentId, cancellationToken);
            return Ok(result);
        }

        /// <summary>
        /// Get a submission by id. A Student may only fetch their own
        /// submission; a Teacher may only fetch a submission for an
        /// assignment they own; an Admin may fetch any.
        /// </summary>
        [HttpGet("{id:int}")]
        [PermissionAuthorize(PermissionNames.SubmissionView)]
        [ProducesResponseType(typeof(SubmissionDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        public async Task<ActionResult<SubmissionDto>> GetById(int id, CancellationToken cancellationToken)
        {
            var result = await _submissionService.GetByIdAsync(id, cancellationToken);
            if (result is null)
                return NotFound();

            if (!IsAdmin)
            {
                if (_currentUserService.Roles.Contains("Student"))
                {
                    var studentId = await ResolveStudentIdAsync(cancellationToken);
                    if (result.StudentId != studentId)
                        return Forbid();
                }
                else if (_currentUserService.Roles.Contains("Teacher"))
                {
                    var teacherId = await ResolveTeacherIdAsync(cancellationToken);
                    var assignment = await _unitOfWork.AssignmentRepository.GetByIdAsync(
                        result.AssignmentId, cancellationToken);
                    if (assignment is null || assignment.TeacherId != teacherId)
                        return Forbid();
                }
                else
                {
                    return Forbid();
                }
            }

            return Ok(result);
        }

        /// <summary>
        /// Submit an answer to a published assignment as the currently
        /// authenticated student. Automatically marked Late if past the
        /// deadline and the assignment allows late submission.
        /// </summary>
        [HttpPost]
        [PermissionAuthorize(PermissionNames.SubmissionSubmit)]
        [Consumes("multipart/form-data")]
        [ProducesResponseType(typeof(SubmissionDto), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        public async Task<ActionResult<SubmissionDto>> Create(
            [FromForm] CreateSubmissionDto request,
            CancellationToken cancellationToken)
        {
            var studentId = await ResolveStudentIdAsync(cancellationToken);
            var result = await _submissionService.CreateAsync(studentId, request, cancellationToken);
            return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
        }

        /// <summary>
        /// Update your own submission. Only allowed before the deadline, only
        /// while the assignment allows resubmission, and only while it has not
        /// already been graded.
        /// </summary>
        [HttpPut("{id:int}")]
        [PermissionAuthorize(PermissionNames.SubmissionSubmit)]
        [Consumes("multipart/form-data")]
        [ProducesResponseType(typeof(SubmissionDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<SubmissionDto>> Update(
            int id,
            [FromForm] UpdateSubmissionDto request,
            CancellationToken cancellationToken)
        {
            var studentId = await ResolveStudentIdAsync(cancellationToken);
            var result = await _submissionService.UpdateAsync(id, studentId, request, cancellationToken);
            return Ok(result);
        }

        /// <summary>Assign marks and feedback to a submission. Only the owning teacher (or Admin) may grade.</summary>
        [HttpPost("{id:int}/grade")]
        [PermissionAuthorize(PermissionNames.SubmissionGrade)]
        [ProducesResponseType(typeof(SubmissionDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<SubmissionDto>> Grade(
            int id,
            [FromBody] GradeSubmissionDto request,
            CancellationToken cancellationToken)
        {
            var requestingId = IsAdmin ? 0 : await ResolveTeacherIdAsync(cancellationToken);
            var result = await _submissionService.GradeAsync(id, requestingId, IsAdmin, request, cancellationToken);
            return Ok(result);
        }

        /// <summary>Manually change a submission's status (e.g. return it for revision). Only the owning teacher (or Admin) may do this.</summary>
        [HttpPost("{id:int}/status")]
        [PermissionAuthorize(PermissionNames.SubmissionManageStatus)]
        [ProducesResponseType(typeof(SubmissionDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<SubmissionDto>> ChangeStatus(
            int id,
            [FromBody] ChangeSubmissionStatusDto request,
            CancellationToken cancellationToken)
        {
            var requestingId = IsAdmin ? 0 : await ResolveTeacherIdAsync(cancellationToken);
            var result = await _submissionService.ChangeStatusAsync(id, requestingId, IsAdmin, request, cancellationToken);
            return Ok(result);
        }
    }
}
