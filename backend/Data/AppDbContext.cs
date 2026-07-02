using CvAnalyzer.Api.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace CvAnalyzer.Api.Data;

/// <summary>
/// Ana veritabanı bağlamı — Identity + uygulama tabloları.
/// </summary>
public class AppDbContext : IdentityDbContext<ApplicationUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Cv> Cvs => Set<Cv>();
    public DbSet<JobPosting> JobPostings => Set<JobPosting>();
    public DbSet<Analysis> Analyses => Set<Analysis>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // ── CV ──
        builder.Entity<Cv>(e =>
        {
            e.HasIndex(c => c.UserId);
            e.Property(c => c.RawText).HasColumnType("text");
        });

        // ── JobPosting ──
        builder.Entity<JobPosting>(e =>
        {
            e.HasIndex(j => j.UserId);
            e.Property(j => j.RawText).HasColumnType("text");
        });

        // ── Analysis ──
        builder.Entity<Analysis>(e =>
        {
            e.HasIndex(a => a.UserId);
            e.Property(a => a.MatchedSkills).HasColumnType("jsonb");
            e.Property(a => a.MissingSkills).HasColumnType("jsonb");
            e.Property(a => a.Suggestions).HasColumnType("jsonb");
            e.HasOne(a => a.Cv).WithMany().HasForeignKey(a => a.CvId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(a => a.Job).WithMany().HasForeignKey(a => a.JobId).OnDelete(DeleteBehavior.Cascade);
        });

        // ── AuditLog ──
        builder.Entity<AuditLog>(e =>
        {
            e.HasIndex(a => a.UserId);
            e.Property(a => a.MetaJson).HasColumnType("jsonb");
        });
    }
}
