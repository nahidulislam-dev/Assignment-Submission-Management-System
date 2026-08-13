using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolERP.Domain.Entities;

namespace SchoolERP.Infrastructure.Persistence.Configurations;

public class SubmissionConfiguration : IEntityTypeConfiguration<Submission>
{
    public void Configure(EntityTypeBuilder<Submission> builder)
    {
        builder.ToTable("Submissions");

        // Primary Key
        builder.HasKey(x => x.Id);

        // Properties
        builder.Property(x => x.AnswerText)
               .HasMaxLength(4000);

        builder.Property(x => x.AttachmentPath)
               .HasMaxLength(500);

        builder.Property(x => x.SubmittedAt)
               .IsRequired();

        builder.Property(x => x.Status)
               .IsRequired()
               .HasDefaultValue(SchoolERP.Domain.Enums.SubmissionStatus.Submitted);

        builder.Property(x => x.MarksObtained)
               .HasColumnType("decimal(6,2)");

        builder.Property(x => x.Feedback)
               .HasMaxLength(2000);

        builder.Property(x => x.CreatedAt)
               .IsRequired();

        builder.Property(x => x.IsDeleted)
               .HasDefaultValue(false);

        // Relationships
        builder.HasOne(x => x.Assignment)
               .WithMany(x => x.Submissions)
               .HasForeignKey(x => x.AssignmentId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Student)
               .WithMany()
               .HasForeignKey(x => x.StudentId)
               .OnDelete(DeleteBehavior.Restrict);

        // One submission per student per assignment (soft-deleted rows are
        // excluded by the repository's queries, not by this index, since a
        // partial/filtered unique index differs per provider).
        builder.HasIndex(x => new { x.AssignmentId, x.StudentId });
        builder.HasIndex(x => x.StudentId);
        builder.HasIndex(x => x.Status);
        builder.HasIndex(x => x.SubmittedAt);
    }
}
