using Microsoft.AspNetCore.Mvc;
using SchoolERP.Api.Authorization;
using SchoolERP.Application.Common.Interfaces;
using SchoolERP.Application.Common.Interfaces.Services;
using SchoolERP.Application.Common.Models;
using SchoolERP.Application.Features.Assignment.DTOs;
using SchoolERP.Application.Features.Assignment.Interfaces;
using SchoolERP.Domain.Constants;

namespace SchoolERP.Api.Controllers
{
    /// <summary>
    /// Manages assignments: a teacher creates/updates/publishes assignments for
    /// a class/section and subject, and reviews the resulting submissions
    /// (see <see cref="SubmissionsController"/>). Students view assignments
    /// visible to their own class/section.
    /// </summary>
    [Route("api/[controller]")]
    [ApiController]
    [Produces("application/json")]
    public class AssignmentsController : ControllerBase
    {
        private readonly IAssignmentService _assignmentService;
        private readonly ICurrentUserService _currentUserService;
        private readonly IUnitOfWork _unitOfWork;

        public AssignmentsController(
            IAssignmentService assignmentService,
            ICurrentUserService currentUserService,
            IUnitOfWork unitOfWork)
        {
            _assignmentService = assignmentService;
            _currentUserService = currentUserService;
            _unitOfWork = unitOfWork;
        }

        private bool IsAdmin => _currentUserService.Roles.Contains("Admin");

        /// <summary>Resolves the Teacher.Id belonging to the currently authenticated login (User) account.</summary>
        private async Task<int> ResolveTeacherIdAsync(CancellationToken cancellationToken)
        {
            var userId = _currentUserService.UserId
                ?? throw new UnauthorizedAccessException("No authenticated user.");

            var teacher = await _unitOfWork.TeacherRepository.GetByUserIdAsync(userId, cancellationToken)
                ?? throw new InvalidOperationException("The current account is not linked to a Teacher profile.");

            return teacher.Id;
        }

        /// <summary>Resolves the Student.Id belonging to the currently authenticated login (User) account.</summary>
        private async Task<int> ResolveStudentIdAsync(CancellationToken cancellationToken)
        {
            var userId = _currentUserService.UserId
                ?? throw new UnauthorizedAccessException("No authenticated user.");

            var student = await _unitOfWork.StudentRepository.GetByUserIdAsync(userId, cancellationToken)
                ?? throw new InvalidOperationException("The current account is not linked to a Student profile.");

            return student.Id;
        }

        /// <summary>Get a search-filtered, paged, sorted list of assignments (Admin/Teacher view).</summary>
        [HttpGet]
        [PermissionAuthorize(PermissionNames.AssignmentView)]
        [ProducesResponseType(typeof(PagedResult<AssignmentDto>), StatusCodes.Status200OK)]
        public async Task<ActionResult<PagedResult<AssignmentDto>>> GetPaged(
            [FromQuery] AssignmentQueryDto query,
            CancellationToken cancellationToken)
        {
            // A non-Admin teacher only ever sees their own assignments.
            if (!IsAdmin)
            {
                query.TeacherId = await ResolveTeacherIdAsync(cancellationToken);
            }

            var result = await _assignmentService.GetPagedAsync(query, cancellationToken);
            return Ok(result);
        }

        /// <summary>Get every published assignment visible to the currently authenticated student.</summary>
        [HttpGet("my")]
        [PermissionAuthorize(PermissionNames.AssignmentView)]
        [ProducesResponseType(typeof(IReadOnlyList<AssignmentDto>), StatusCodes.Status200OK)]
        public async Task<ActionResult<IReadOnlyList<AssignmentDto>>> GetMyAssignments(CancellationToken cancellationToken)
        {
            var studentId = await ResolveStudentIdAsync(cancellationToken);
            var result = await _assignmentService.GetVisibleToStudentAsync(studentId, cancellationToken);
            return Ok(result);
        }

        /// <summary>
        /// Get an assignment by id. A Teacher may only fetch an assignment
        /// they own; a Student may only fetch an assignment visible to their
        /// own class/section (and only once it is published); an Admin may
        /// fetch any.
        /// </summary>
        [HttpGet("{id:int}")]
        [PermissionAuthorize(PermissionNames.AssignmentView)]
        [ProducesResponseType(typeof(AssignmentDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        public async Task<ActionResult<AssignmentDto>> GetById(int id, CancellationToken cancellationToken)
        {
            var result = await _assignmentService.GetByIdAsync(id, cancellationToken);
            if (result is null)
                return NotFound();

            if (!IsAdmin)
            {
                if (_currentUserService.Roles.Contains("Teacher"))
                {
                    var teacherId = await ResolveTeacherIdAsync(cancellationToken);
                    if (result.TeacherId != teacherId)
                        return Forbid();
                }
                else if (_currentUserService.Roles.Contains("Student"))
                {
                    var studentId = await ResolveStudentIdAsync(cancellationToken);
                    var student = await _unitOfWork.StudentRepository.GetByIdAsync(studentId, cancellationToken)
                        ?? throw new InvalidOperationException("The current account is not linked to a Student profile.");

                    var visibleToClass = result.SchoolClassId == student.ClassId &&
                        (result.SectionId == null || result.SectionId == student.SectionId);

                    var isVisibleToStudent = visibleToClass &&
                        result.Status == Domain.Enums.AssignmentStatus.Published;

                    if (!isVisibleToStudent)
                        return Forbid();
                }
                else
                {
                    // No recognized scoping role — deny rather than fall through unscoped.
                    return Forbid();
                }
            }

            return Ok(result);
        }

        /// <summary>Create a new assignment as a draft, owned by the currently authenticated teacher.</summary>
        [HttpPost]
        [PermissionAuthorize(PermissionNames.AssignmentCreate)]
        [Consumes("multipart/form-data")]
        [ProducesResponseType(typeof(AssignmentDto), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<AssignmentDto>> Create(
            [FromForm] CreateAssignmentDto request,
            CancellationToken cancellationToken)
        {
            var teacherId = await ResolveTeacherIdAsync(cancellationToken);
            var result = await _assignmentService.CreateAsync(teacherId, request, cancellationToken);
            return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
        }

        /// <summary>Update an existing assignment. Only allowed while it has zero submissions.</summary>
        [HttpPut("{id:int}")]
        [PermissionAuthorize(PermissionNames.AssignmentEdit)]
        [Consumes("multipart/form-data")]
        [ProducesResponseType(typeof(AssignmentDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<AssignmentDto>> Update(
            int id,
            [FromForm] UpdateAssignmentDto request,
            CancellationToken cancellationToken)
        {
            if (id != request.Id)
                return BadRequest("Route Id and Assignment Id must match.");

            var requestingId = IsAdmin ? 0 : await ResolveTeacherIdAsync(cancellationToken);
            var result = await _assignmentService.UpdateAsync(id, requestingId, IsAdmin, request, cancellationToken);
            return Ok(result);
        }

        /// <summary>Publish a draft assignment, making it visible to students of its class/section.</summary>
        [HttpPost("{id:int}/publish")]
        [PermissionAuthorize(PermissionNames.AssignmentPublish)]
        [ProducesResponseType(typeof(AssignmentDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<AssignmentDto>> Publish(int id, CancellationToken cancellationToken)
        {
            var requestingId = IsAdmin ? 0 : await ResolveTeacherIdAsync(cancellationToken);
            var result = await _assignmentService.PublishAsync(id, requestingId, IsAdmin, cancellationToken);
            return Ok(result);
        }

        /// <summary>Revert a published assignment back to draft. Only allowed while it has zero submissions.</summary>
        [HttpPost("{id:int}/unpublish")]
        [PermissionAuthorize(PermissionNames.AssignmentPublish)]
        [ProducesResponseType(typeof(AssignmentDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<AssignmentDto>> Unpublish(int id, CancellationToken cancellationToken)
        {
            var requestingId = IsAdmin ? 0 : await ResolveTeacherIdAsync(cancellationToken);
            var result = await _assignmentService.UnpublishAsync(id, requestingId, IsAdmin, cancellationToken);
            return Ok(result);
        }

        /// <summary>Delete (soft-delete) an assignment. Only allowed while it has zero submissions.</summary>
        [HttpDelete("{id:int}")]
        [PermissionAuthorize(PermissionNames.AssignmentDelete)]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
        {
            var requestingId = IsAdmin ? 0 : await ResolveTeacherIdAsync(cancellationToken);
            await _assignmentService.DeleteAsync(id, requestingId, IsAdmin, cancellationToken);
            return NoContent();
        }
    }
}
