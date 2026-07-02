using Microsoft.AspNetCore.Identity;

namespace CvAnalyzer.Api.Entities;

/// <summary>
/// Uygulama kullanıcısı — Identity üzerine FullName ve CreatedAt eklendi.
/// </summary>
public class ApplicationUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
