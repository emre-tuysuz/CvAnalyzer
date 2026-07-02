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
[Route("api/jobs")]
[Authorize]
public class JobsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuditService _auditService;

    public JobsController(AppDbContext db, AuditService auditService)
    {
        _db = db;
        _auditService = auditService;
    }

    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    /// <summary>
    /// Kullanıcının iş ilanlarını listeler.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var jobs = await _db.JobPostings
            .Where(j => j.UserId == UserId)
            .OrderByDescending(j => j.CreatedAt)
            .Select(j => new JobResponseDto
            {
                Id = j.Id,
                Title = j.Title,
                Company = j.Company,
                RawText = j.RawText,
                CreatedAt = j.CreatedAt
            })
            .ToListAsync();

        return Ok(jobs);
    }

    /// <summary>
    /// Belirli bir iş ilanını getirir (IDOR koruması).
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var job = await _db.JobPostings.FirstOrDefaultAsync(j => j.Id == id && j.UserId == UserId);
        if (job == null) return NotFound(new { error = "İş ilanı bulunamadı." });

        return Ok(new JobResponseDto
        {
            Id = job.Id,
            Title = job.Title,
            Company = job.Company,
            RawText = job.RawText,
            CreatedAt = job.CreatedAt
        });
    }

    /// <summary>
    /// Yeni iş ilanı oluşturur (JSON). Metin içinde satır sonu için <c>\n</c> kullanın; tırnak içinde gerçek satır sonu JSON standardına aykırıdır.
    /// </summary>
    [HttpPost]
    [Consumes("application/json")]
    public async Task<IActionResult> Create([FromBody] JobCreateDto? dto)
    {
        if (dto is null)
        {
            return BadRequest(new
            {
                error = "İstek gövdesi geçerli JSON değil veya eksik. Çok satırlı ilan metni için POST /api/jobs/form kullanın veya JSON string içinde satır sonlarını \\n ile kaçışlayın."
            });
        }

        return await CreateJobAsync(dto);
    }

    /// <summary>
    /// Yeni iş ilanı oluşturur (multipart/form-data). Çok satırlı ilan metnini Swagger veya form ile yapıştırmak için kullanın.
    /// </summary>
    [HttpPost("form")]
    [Consumes("multipart/form-data")]
    public Task<IActionResult> CreateFromForm([FromForm] JobCreateDto dto) => CreateJobAsync(dto);

    private async Task<IActionResult> CreateJobAsync(JobCreateDto dto)
    {
        var job = new JobPosting
        {
            UserId = UserId,
            Title = dto.Title,
            Company = dto.Company,
            RawText = dto.RawText,
            CreatedAt = DateTime.UtcNow
        };

        _db.JobPostings.Add(job);
        await _db.SaveChangesAsync();

        await _auditService.LogAsync(UserId, "JobCreated", "Job", job.Id.ToString());

        return CreatedAtAction(nameof(GetById), new { id = job.Id }, new JobResponseDto
        {
            Id = job.Id,
            Title = job.Title,
            Company = job.Company,
            RawText = job.RawText,
            CreatedAt = job.CreatedAt
        });
    }

    /// <summary>
    /// İş ilanı günceller (IDOR koruması).
    /// </summary>
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] JobUpdateDto dto)
    {
        var job = await _db.JobPostings.FirstOrDefaultAsync(j => j.Id == id && j.UserId == UserId);
        if (job == null) return NotFound(new { error = "İş ilanı bulunamadı." });

        job.Title = dto.Title;
        job.Company = dto.Company;
        job.RawText = dto.RawText;
        await _db.SaveChangesAsync();

        await _auditService.LogAsync(UserId, "JobUpdated", "Job", job.Id.ToString());

        return Ok(new JobResponseDto
        {
            Id = job.Id,
            Title = job.Title,
            Company = job.Company,
            RawText = job.RawText,
            CreatedAt = job.CreatedAt
        });
    }

    /// <summary>
    /// İş ilanı siler (IDOR koruması).
    /// </summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var job = await _db.JobPostings.FirstOrDefaultAsync(j => j.Id == id && j.UserId == UserId);
        if (job == null) return NotFound(new { error = "İş ilanı bulunamadı." });

        _db.JobPostings.Remove(job);
        await _db.SaveChangesAsync();

        await _auditService.LogAsync(UserId, "JobDeleted", "Job", job.Id.ToString());

        return NoContent();
    }
}
