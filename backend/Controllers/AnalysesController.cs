using System.Security.Claims;
using CvAnalyzer.Api.Dtos;
using CvAnalyzer.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CvAnalyzer.Api.Controllers;

[ApiController]
[Route("api/analyses")]
[Authorize]
public class AnalysesController : ControllerBase
{
    private readonly AnalysisService _analysisService;
    private readonly PdfService _pdfService;
    private readonly AuditService _auditService;

    public AnalysesController(AnalysisService analysisService, PdfService pdfService, AuditService auditService)
    {
        _analysisService = analysisService;
        _pdfService = pdfService;
        _auditService = auditService;
    }

    private string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    /// <summary>
    /// Yeni analiz oluşturur — AI çağrısı yapar, skor hesaplar, kaydeder.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] AnalysisCreateDto dto)
    {
        var result = await _analysisService.CreateAsync(UserId, dto);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    /// <summary>
    /// Kullanıcının tüm analizlerini listeler.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var analyses = await _analysisService.GetAllAsync(UserId);
        return Ok(analyses);
    }

    /// <summary>
    /// Belirli bir analizi getirir (IDOR koruması).
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var result = await _analysisService.GetByIdAsync(UserId, id);
        if (result == null) return NotFound(new { error = "Analiz bulunamadı." });
        return Ok(result);
    }

    /// <summary>
    /// Analiz raporunu PDF olarak indirir (IDOR koruması).
    /// </summary>
    [HttpGet("{id}/pdf")]
    public async Task<IActionResult> DownloadPdf(Guid id)
    {
        var analysis = await _analysisService.GetEntityByIdAsync(UserId, id);
        if (analysis == null) return NotFound(new { error = "Analiz bulunamadı." });

        var pdfBytes = _pdfService.GenerateAnalysisReport(analysis);

        await _auditService.LogAsync(UserId, "AnalysisPdfDownloaded", "Analysis", id.ToString());

        return File(pdfBytes, "application/pdf", $"analysis-{id}.pdf");
    }
}
