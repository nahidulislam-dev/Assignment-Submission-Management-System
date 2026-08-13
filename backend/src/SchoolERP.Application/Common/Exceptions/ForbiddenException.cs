namespace SchoolERP.Application.Common.Exceptions;

/// <summary>
/// Thrown by a service when an authenticated, permission-having user still
/// isn't allowed to act on a specific record (e.g. a Teacher trying to edit
/// another teacher's assignment, or a Student trying to view another
/// student's submission). Translated to an HTTP 403 by the API's exception
/// middleware. This is distinct from ASP.NET's policy-based
/// [PermissionAuthorize] checks, which run before the request even reaches
/// the service and only know about roles/permissions, not record ownership.
/// </summary>
public class ForbiddenException : Exception
{
    public ForbiddenException(string message) : base(message)
    {
    }
}
