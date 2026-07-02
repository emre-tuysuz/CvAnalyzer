using System.Security.Claims;
using CvAnalyzer.Api.Data;
using CvAnalyzer.Api.Dtos;
using CvAnalyzer.Api.Entities;
using CvAnalyzer.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CvAnalyzer.Api.Controllers;

[ApiController]
[Route("api/cvs")]
[Authorize]
public class CvsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuditService _auditService;
    private readonly FileUploadService _fileService;

    public CvsController(AppDbContext db, AuditService auditService, FileUploadService fileService)
    {
        _db = db;
        _auditService = auditService;
        _fileService = fileService;
    }

    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    /// <summary>
    /// Kullanıcının CV'lerini listeler.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var cvs = await _db.Cvs
            .Where(c => c.UserId == UserId)
            .OrderByDescending(c => c.CreatedAt)
            .Select(c => new CvResponseDto
            {
                Id = c.Id,
                Title = c.Title,
                RawText = c.RawText,
                CreatedAt = c.CreatedAt
            })
            .ToListAsync();

        return Ok(cvs);
    }

    /// <summary>
    /// Belirli bir CV'yi getirir (IDOR koruması).
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var cv = await _db.Cvs.FirstOrDefaultAsync(c => c.Id == id && c.UserId == UserId);
        if (cv == null) return NotFound(new { error = "CV bulunamadı." });

        return Ok(new CvResponseDto
        {
            Id = cv.Id,
            Title = cv.Title,
            RawText = cv.RawText,
            CreatedAt = cv.CreatedAt
        });
    }

    /// <summary>
    /// Yeni CV oluşturur (metin ile).
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CvCreateDto dto)
    {
        var cv = new Cv
        {
            UserId = UserId,
            Title = dto.Title,
            RawText = dto.RawText,
            CreatedAt = DateTime.UtcNow
        };

        _db.Cvs.Add(cv);
        await _db.SaveChangesAsync();

        await _auditService.LogAsync(UserId, "CvCreated", "Cv", cv.Id.ToString());

        return CreatedAtAction(nameof(GetById), new { id = cv.Id }, new CvResponseDto
        {
            Id = cv.Id,
            Title = cv.Title,
            RawText = cv.RawText,
            CreatedAt = cv.CreatedAt
        });
    }

    /// <summary>
    /// PDF veya DOCX dosyasından CV oluşturur.
    /// Dosya yüklenir, metin çıkarılır, CV kaydedilir.
    /// </summary>
    [HttpPost("upload")]
    [RequestSizeLimit(5 * 1024 * 1024)] // 5 MB limit
    public async Task<IActionResult> Upload([FromForm] CvUploadForm form)
    {
        var file = form.File;
        var title = form.Title;

        if (file == null || file.Length == 0)
            return BadRequest(new { error = "Dosya yüklenmedi." });

        if (string.IsNullOrWhiteSpace(title) || title.Length < 2)
            return BadRequest(new { error = "Başlık en az 2 karakter olmalıdır." });

        if (file.Length > FileUploadService.MaxFileSize)
            return BadRequest(new { error = "Dosya boyutu 5 MB'ı aşamaz." });

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!FileUploadService.AllowedExtensions.Contains(extension))
            return BadRequest(new { error = "Sadece PDF ve DOCX dosyaları desteklenir." });

        // Dosyadan metin çıkar
        using var stream = file.OpenReadStream();
        var rawText = await _fileService.ExtractTextAsync(stream, file.FileName);

        var cv = new Cv
        {
            UserId = UserId,
            Title = title.Trim(),
            RawText = rawText,
            CreatedAt = DateTime.UtcNow
        };

        _db.Cvs.Add(cv);
        await _db.SaveChangesAsync();

        await _auditService.LogAsync(UserId, "CvCreated", "Cv", cv.Id.ToString(),
            new { source = "FileUpload", fileName = file.FileName });

        return CreatedAtAction(nameof(GetById), new { id = cv.Id }, new CvResponseDto
        {
            Id = cv.Id,
            Title = cv.Title,
            RawText = cv.RawText,
            CreatedAt = cv.CreatedAt
        });
    }

    /// <summary>
    /// CV günceller (IDOR koruması).
    /// </summary>
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] CvUpdateDto dto)
    {
        var cv = await _db.Cvs.FirstOrDefaultAsync(c => c.Id == id && c.UserId == UserId);
        if (cv == null) return NotFound(new { error = "CV bulunamadı." });

        cv.Title = dto.Title;
        cv.RawText = dto.RawText;
        await _db.SaveChangesAsync();

        await _auditService.LogAsync(UserId, "CvUpdated", "Cv", cv.Id.ToString());

        return Ok(new CvResponseDto
        {
            Id = cv.Id,
            Title = cv.Title,
            RawText = cv.RawText,
            CreatedAt = cv.CreatedAt
        });
    }

    /// <summary>
    /// CV siler (IDOR koruması).
    /// </summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var cv = await _db.Cvs.FirstOrDefaultAsync(c => c.Id == id && c.UserId == UserId);
        if (cv == null) return NotFound(new { error = "CV bulunamadı." });

        _db.Cvs.Remove(cv);
        await _db.SaveChangesAsync();

        await _auditService.LogAsync(UserId, "CvDeleted", "Cv", cv.Id.ToString());

        return NoContent();
    }
}
