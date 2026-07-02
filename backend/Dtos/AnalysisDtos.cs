using System.ComponentModel.DataAnnotations;

namespace CvAnalyzer.Api.Dtos;

public class AnalysisCreateDto
{
    [Required(ErrorMessage = "CV ID zorunludur.")]
    public Guid CvId { get; set; }

    [Required(ErrorMessage = "İş ilanı ID zorunludur.")]
    public Guid JobId { get; set; }
}

public class AnalysisResponseDto
{
    public Guid Id { get; set; }
    public Guid CvId { get; set; }
    public string CvTitle { get; set; } = string.Empty;
    public Guid JobId { get; set; }
    public string JobTitle { get; set; } = string.Empty;
    public string JobCompany { get; set; } = string.Empty;
    public int Score { get; set; }
    public List<string> MatchedSkills { get; set; } = new();
    public List<string> MissingSkills { get; set; } = new();
    public List<string> Suggestions { get; set; } = new();
    public string Explanation { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
