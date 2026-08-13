using AutoMapper;
using SchoolERP.Application.Features.Submission.DTOs;
using SchoolERP.Domain.Entities;

namespace SchoolERP.Application.Mappings;

/// <summary>AutoMapper profile for the Submission feature.</summary>
public class SubmissionProfile : Profile
{
    public SubmissionProfile()
    {
        CreateMap<Submission, SubmissionDto>()
            .ForMember(dest => dest.AssignmentTitle, opt => opt.MapFrom(src => src.Assignment.Title))
            .ForMember(dest => dest.AssignmentDeadline, opt => opt.MapFrom(src => src.Assignment.Deadline))
            .ForMember(dest => dest.AssignmentMaxMarks, opt => opt.MapFrom(src => src.Assignment.MaxMarks))
            .ForMember(dest => dest.StudentName, opt => opt.MapFrom(src => src.Student.FullName))
            .ForMember(dest => dest.StudentRollNo, opt => opt.MapFrom(src => src.Student.RollNo));
    }
}
