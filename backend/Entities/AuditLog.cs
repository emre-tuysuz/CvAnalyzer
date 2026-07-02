namespace CvAnalyzer.Api.Entities;

/// <summary>
/// Denetim kaydı — her önemli işlem loglanır.
/// </summary>
public class AuditLog
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserId { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;       // ör: "AnalysisCreated"
    public string EntityType { get; set; } = string.Empty;   // ör: "Analysis"
    public string? EntityId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? MetaJson { get; set; }                     // jsonb
}
