using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SchoolERP.Domain.Entities;

namespace SchoolERP.Infrastructure.Persistence.Configurations;

public class AssignmentConfiguration : IEntityTypeConfiguration<Assignment>
{
    public void Configure(EntityTypeBuilder<Assignment> builder)
    {
        builder.ToTable("Assignments");

        // Primary Key
        builder.HasKey(x => x.Id);

        // Properties
        builder.Property(x => x.Title)
               .IsRequired()
               .HasMaxLength(200);

        builder.Property(x => x.Description)
               .IsRequired()
               .HasMaxLength(4000);

        builder.Property(x => x.Deadline)
               .IsRequired();

        builder.Property(x => x.MaxMarks)
               .HasColumnType("decimal(6,2)")
               .IsRequired();

        builder.Property(x => x.Status)
               .IsRequired()
               .HasDefaultValue(SchoolERP.Domain.Enums.AssignmentStatus.Draft);

        builder.Property(x => x.AllowLateSubmission)
               .HasDefaultValue(false);

        builder.Property(x => x.AllowResubmission)
               .HasDefaultValue(true);

        builder.Property(x => x.AttachmentPath)
               .HasMaxLength(500);

        builder.Property(x => x.CreatedAt)
               .IsRequired();

        builder.Property(x => x.IsDeleted)
               .HasDefaultValue(false);

        // Relationships — restricted deletes so the SQL-side academic graph
        // (classes/sections/subjects/teachers) can't be silently cascaded
        // away by an assignment delete; the app uses soft deletes anyway.
        builder.HasOne(x => x.SchoolClass)
               .WithMany()
               .HasForeignKey(x => x.SchoolClassId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Section)
               .WithMany()
               .HasForeignKey(x => x.SectionId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Subject)
               .WithMany()
               .HasForeignKey(x => x.SubjectId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Teacher)
               .WithMany()
               .HasForeignKey(x => x.TeacherId)
               .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(x => x.Submissions)
               .WithOne(x => x.Assignment)
               .HasForeignKey(x => x.AssignmentId)
               .OnDelete(DeleteBehavior.Restrict);

        // Indexes
        builder.HasIndex(x => x.SchoolClassId);
        builder.HasIndex(x => x.SectionId);
        builder.HasIndex(x => x.SubjectId);
        builder.HasIndex(x => x.TeacherId);
        builder.HasIndex(x => x.Status);
        builder.HasIndex(x => x.Deadline);
    }
}
