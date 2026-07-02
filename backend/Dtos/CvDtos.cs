using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace CvAnalyzer.Api.Dtos;

/// <summary>
/// multipart/form-data ile CV yükleme (Swagger uyumu için tek [FromForm] parametresi).
/// </summary>
public class CvUploadForm
{
    [Required(ErrorMessage = "Dosya zorunludur.")]
    public IFormFile File { get; set; } = null!;

    [Required(ErrorMessage = "Başlık zorunludur.")]
    [StringLength(200, MinimumLength = 2, ErrorMessage = "Başlık 2–200 karakter olmalıdır.")]
    public string Title { get; set; } = string.Empty;
}

public class CvCreateDto
{
    [Required(ErrorMessage = "Başlık zorunludur.")]
    [StringLength(200, MinimumLength = 2)]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "CV metni zorunludur.")]
    [MinLength(10, ErrorMessage = "CV metni en az 10 karakter olmalıdır.")]
    public string RawText { get; set; } = string.Empty;
}

public class CvUpdateDto
{
    [Required(ErrorMessage = "Başlık zorunludur.")]
    [StringLength(200, MinimumLength = 2)]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "CV metni zorunludur.")]
    [MinLength(10, ErrorMessage = "CV metni en az 10 karakter olmalıdır.")]
    public string RawText { get; set; } = string.Empty;
}

public class CvResponseDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string RawText { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
