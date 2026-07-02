using System.Text.Json;
using CvAnalyzer.Api.Data;
using CvAnalyzer.Api.Entities;

namespace CvAnalyzer.Api.Services;

/// <summary>
/// Denetim kaydı servisi — önemli işlemleri loglar.
/// </summary>
public class AuditService
{
    private readonly AppDbContext _db;

    public AuditService(AppDbContext db)
    {
        _db = db;
    }

    public async Task LogAsync(string userId, string action, string entityType,
        string? entityId = null, object? meta = null)
    {
        var log = new AuditLog
        {
            UserId = userId,
            Action = action,
            EntityType = entityType,
            EntityId = entityId,
            CreatedAt = DateTime.UtcNow,
            MetaJson = meta != null ? JsonSerializer.Serialize(meta) : null
        };

        _db.AuditLogs.Add(log);
        await _db.SaveChangesAsync();
    }
}
