namespace CvAnalyzer.Api.Entities;

/// <summary>
/// CV-iş uyum analizi sonucu. Skills alanları JSON (jsonb) olarak saklanır.
/// </summary>
public class Analysis
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserId { get; set; } = string.Empty;
    public Guid CvId { get; set; }
    public Guid JobId { get; set; }
    public int Score { get; set; }
    public string MatchedSkills { get; set; } = "[]";   // jsonb
    public string MissingSkills { get; set; } = "[]";    // jsonb
    public string Suggestions { get; set; } = "[]";      // jsonb
    public string Explanation { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ApplicationUser? User { get; set; }
    public Cv? Cv { get; set; }
    public JobPosting? Job { get; set; }
}
