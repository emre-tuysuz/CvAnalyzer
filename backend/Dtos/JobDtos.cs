using System.ComponentModel.DataAnnotations;

namespace CvAnalyzer.Api.Dtos;

public class JobCreateDto
{
    [Required(ErrorMessage = "Başlık zorunludur.")]
    [StringLength(200, MinimumLength = 2)]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Şirket adı zorunludur.")]
    [StringLength(200, MinimumLength = 1)]
    public string Company { get; set; } = string.Empty;

    [Required(ErrorMessage = "İlan metni zorunludur.")]
    [MinLength(10, ErrorMessage = "İlan metni en az 10 karakter olmalıdır.")]
    public string RawText { get; set; } = string.Empty;
}

public class JobUpdateDto
{
    [Required(ErrorMessage = "Başlık zorunludur.")]
    [StringLength(200, MinimumLength = 2)]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Şirket adı zorunludur.")]
    [StringLength(200, MinimumLength = 1)]
    public string Company { get; set; } = string.Empty;

    [Required(ErrorMessage = "İlan metni zorunludur.")]
    [MinLength(10, ErrorMessage = "İlan metni en az 10 karakter olmalıdır.")]
    public string RawText { get; set; } = string.Empty;
}

public class JobResponseDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Company { get; set; } = string.Empty;
    public string RawText { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
