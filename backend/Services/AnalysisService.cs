using System.Text.Json;
using CvAnalyzer.Api.Data;
using CvAnalyzer.Api.Dtos;
using CvAnalyzer.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace CvAnalyzer.Api.Services;

/// <summary>
/// Analiz servisi — AI çağrısı, skor hesaplama, DB kayıt.
/// </summary>
public class AnalysisService
{
    private readonly AppDbContext _db;
    private readonly AiService _aiService;
    private readonly AuditService _auditService;

    public AnalysisService(AppDbContext db, AiService aiService, AuditService auditService)
    {
        _db = db;
        _aiService = aiService;
        _auditService = auditService;
    }

    /// <summary>
    /// Yeni bir analiz oluşturur: AI'dan sonuç al, skor hesapla, kaydet.
    /// </summary>
    public async Task<AnalysisResponseDto> CreateAsync(string userId, AnalysisCreateDto dto)
    {
        // CV ve Job'un kullanıcıya ait olup olmadığını kontrol et
        var cv = await _db.Cvs.FirstOrDefaultAsync(c => c.Id == dto.CvId && c.UserId == userId)
            ?? throw new KeyNotFoundException("CV bulunamadı veya erişim yetkiniz yok.");

        var job = await _db.JobPostings.FirstOrDefaultAsync(j => j.Id == dto.JobId && j.UserId == userId)
            ?? throw new KeyNotFoundException("İş ilanı bulunamadı veya erişim yetkiniz yok.");

        // AI analizi
        var aiResult = await _aiService.AnalyzeAsync(cv.RawText, job.RawText);

        // AI yanıtından teknik ve genel becerileri al
        // Yeni alanlar varsa onları kullan, yoksa eski alanlara fallback yap
        var cvTech = NormalizeSkills(
            aiResult.CvTechSkills.Count > 0 ? aiResult.CvTechSkills : aiResult.CvSkills);
        var jobTech = NormalizeSkills(
            aiResult.JobTechSkills.Count > 0 ? aiResult.JobTechSkills : aiResult.JobSkills);
        var jobGeneral = NormalizeSkills(aiResult.JobGeneralSkills);

        // Eşleşme hesapla (teknik beceriler üzerinden)
        var matched = cvTech.Intersect(jobTech).ToList();
        var missing = jobTech.Except(cvTech).ToList();

        // Uyumluluk için eski alanları da doldur
        var cvSkills = NormalizeSkills(aiResult.CvSkills.Count > 0 ? aiResult.CvSkills : aiResult.CvTechSkills);
        var jobSkills = NormalizeSkills(aiResult.JobSkills.Count > 0 ? aiResult.JobSkills : aiResult.JobTechSkills);

        int score;
        string explanation;

        if (jobTech.Count == 0 && jobGeneral.Count == 0)
        {
            score = 50;
            explanation = aiResult.ShortExplanation +
                "\n\n[Not: İş ilanından belirli beceri çıkarılamadığı için skor 50 olarak belirlenmiştir.]";
        }
        else
        {
            // Ağırlıklı skor: Teknik beceriler %80, genel şartlar %20
            double techScore = 0;
            double generalScore = 0;

            if (jobTech.Count > 0)
            {
                techScore = (double)matched.Count / jobTech.Count * 100;
            }

            // Genel şartlar için basit bir eşleşme (CV'de genelde mezuniyet, deneyim yılı yazmaz)
            // Bu yüzden genel şartlara daha düşük ağırlık veriyoruz
            if (jobGeneral.Count > 0)
            {
                // Genel şartlar genelde CV'de doğrudan eşleşmez, 50 puan ver
                generalScore = 50;
            }

            if (jobTech.Count > 0 && jobGeneral.Count > 0)
            {
                score = (int)Math.Round(techScore * 0.80 + generalScore * 0.20);
            }
            else if (jobTech.Count > 0)
            {
                score = (int)Math.Round(techScore);
            }
            else
            {
                score = (int)Math.Round(generalScore);
            }

            score = Math.Clamp(score, 0, 100);
            explanation = aiResult.ShortExplanation;
        }

        // Analizi kaydet
        var analysis = new Analysis
        {
            UserId = userId,
            CvId = cv.Id,
            JobId = job.Id,
            Score = score,
            MatchedSkills = JsonSerializer.Serialize(matched),
            MissingSkills = JsonSerializer.Serialize(missing),
            Suggestions = JsonSerializer.Serialize(aiResult.Suggestions),
            Explanation = explanation,
            CreatedAt = DateTime.UtcNow
        };

        _db.Analyses.Add(analysis);
        await _db.SaveChangesAsync();

        // Audit log
        await _auditService.LogAsync(userId, "AnalysisCreated", "Analysis",
            analysis.Id.ToString(),
            new { score, cvId = cv.Id, jobId = job.Id });

        return MapToDto(analysis, cv.Title, job.Title, job.Company);
    }

    /// <summary>
    /// Kullanıcının tüm analizlerini listeler.
    /// </summary>
    public async Task<List<AnalysisResponseDto>> GetAllAsync(string userId)
    {
        var analyses = await _db.Analyses
            .Where(a => a.UserId == userId)
            .Include(a => a.Cv)
            .Include(a => a.Job)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync();

        return analyses.Select(a => MapToDto(a, a.Cv?.Title ?? "", a.Job?.Title ?? "", a.Job?.Company ?? "")).ToList();
    }

    /// <summary>
    /// Belirli bir analizi getirir (IDOR kontrolü ile).
    /// </summary>
    public async Task<AnalysisResponseDto?> GetByIdAsync(string userId, Guid id)
    {
        var a = await _db.Analyses
            .Include(x => x.Cv)
            .Include(x => x.Job)
            .FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId);

        if (a == null) return null;

        return MapToDto(a, a.Cv?.Title ?? "", a.Job?.Title ?? "", a.Job?.Company ?? "");
    }

    /// <summary>
    /// PDF için ham analiz entity'sini getirir.
    /// </summary>
    public async Task<Analysis?> GetEntityByIdAsync(string userId, Guid id)
    {
        return await _db.Analyses
            .Include(a => a.Cv)
            .Include(a => a.Job)
            .Include(a => a.User)
            .FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId);
    }

    // ── Yardımcılar ──

    private static List<string> NormalizeSkills(List<string> skills)
    {
        return skills
            .Select(s => s.Trim().ToLowerInvariant())
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Distinct()
            .ToList();
    }

    private static AnalysisResponseDto MapToDto(Analysis a, string cvTitle, string jobTitle, string jobCompany)
    {
        return new AnalysisResponseDto
        {
            Id = a.Id,
            CvId = a.CvId,
            CvTitle = cvTitle,
            JobId = a.JobId,
            JobTitle = jobTitle,
            JobCompany = jobCompany,
            Score = a.Score,
            MatchedSkills = JsonSerializer.Deserialize<List<string>>(a.MatchedSkills) ?? new(),
            MissingSkills = JsonSerializer.Deserialize<List<string>>(a.MissingSkills) ?? new(),
            Suggestions = JsonSerializer.Deserialize<List<string>>(a.Suggestions) ?? new(),
            Explanation = a.Explanation,
            CreatedAt = a.CreatedAt
        };
    }
}
