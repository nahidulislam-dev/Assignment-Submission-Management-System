using SchoolERP.Domain.Common;

namespace SchoolERP.Domain.Entities;

/// <summary>Represents an enrolled student.</summary>
public class Student : BaseEntity
{
    public string AdmissionNumber { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public DateTime DateOfBirth { get; set; }
    public string RollNo { get; set; } = string.Empty;
    public DateTime AdmissionDate { get; set; }
    public string Gender { get; set; } = string.Empty;
    public string? BloodGroup { get; set; }
    public string? Address { get; set; }
    public string? Photo { get; set; }

    public int ClassId { get; set; }
    public SchoolClass? SchoolClass { get; set; }

    public int SectionId { get; set; }
    public Section? Section { get; set; }

    /// <summary>
    /// Link to the student's own login account, added for the Assignment &amp;
    /// Submission module so an authenticated Student user can be resolved to
    /// their Student record. Nullable/optional so it does not break any
    /// student created without a login.
    /// </summary>
    public int? UserId { get; set; }
    public User? User { get; set; }

    public ICollection<StudentGuardian> StudentGuardians { get; set; } = new List<StudentGuardian>();
    public ICollection<StudentAttendance> Attendances { get; set; } = new List<StudentAttendance>();
    public ICollection<Result> Results { get; set; } = new List<Result>();
}
