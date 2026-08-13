using AutoMapper;
using SchoolERP.Application.Features.Assignment.DTOs;
using SchoolERP.Domain.Entities;

namespace SchoolERP.Application.Mappings;

/// <summary>AutoMapper profile for the Assignment feature.</summary>
public class AssignmentProfile : Profile
{
    public AssignmentProfile()
    {
        CreateMap<Assignment, AssignmentDto>()
            .ForMember(dest => dest.SchoolClassName, opt => opt.MapFrom(src => src.SchoolClass.Name))
            .ForMember(dest => dest.SectionName, opt => opt.MapFrom(src => src.Section != null ? src.Section.Name : null))
            .ForMember(dest => dest.SubjectName, opt => opt.MapFrom(src => src.Subject.Name))
            .ForMember(dest => dest.TeacherName, opt => opt.MapFrom(src =>
                src.Teacher.Employee != null ? src.Teacher.Employee.FullName : string.Empty))
            .ForMember(dest => dest.SubmissionCount, opt => opt.MapFrom(src => src.Submissions.Count(s => !s.IsDeleted)))
            .ForMember(dest => dest.IsPastDeadline, opt => opt.MapFrom(src => src.Deadline < DateTime.UtcNow));

        CreateMap<CreateAssignmentDto, Assignment>()
            .ForMember(dest => dest.AttachmentPath, opt => opt.Ignore())
            .ForMember(dest => dest.Status, opt => opt.Ignore())
            .ForMember(dest => dest.TeacherId, opt => opt.Ignore());

        CreateMap<UpdateAssignmentDto, Assignment>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.AttachmentPath, opt => opt.Ignore())
            .ForMember(dest => dest.Status, opt => opt.Ignore())
            .ForMember(dest => dest.TeacherId, opt => opt.Ignore());
    }
}
