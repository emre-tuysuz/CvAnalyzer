using System.Security.Claims;
using CvAnalyzer.Api.Auth;
using CvAnalyzer.Api.Dtos;
using CvAnalyzer.Api.Entities;
using CvAnalyzer.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace CvAnalyzer.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly JwtTokenService _jwtService;
    private readonly AuditService _auditService;

    public AuthController(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager,
        JwtTokenService jwtService,
        AuditService auditService)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _jwtService = jwtService;
        _auditService = auditService;
    }

    /// <summary>
    /// Yeni kullanıcı kaydı — default rol: User
    /// </summary>
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        var existingUser = await _userManager.FindByEmailAsync(dto.Email);
        if (existingUser != null)
            return BadRequest(new { error = "Bu e-posta adresi zaten kayıtlı." });

        var user = new ApplicationUser
        {
            UserName = dto.Email,
            Email = dto.Email,
            FullName = dto.FullName,
            EmailConfirmed = true,
            CreatedAt = DateTime.UtcNow
        };

        var result = await _userManager.CreateAsync(user, dto.Password);
        if (!result.Succeeded)
        {
            var errors = result.Errors.Select(e => e.Description);
            return BadRequest(new { error = string.Join(" ", errors) });
        }

        await _userManager.AddToRoleAsync(user, "User");
        await _auditService.LogAsync(user.Id, "Register", "Auth", user.Id);

        return Ok(new { message = "Kayıt başarılı." });
    }

    /// <summary>
    /// Kullanıcı girişi — JWT token döner.
    /// </summary>
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        if (user == null)
            return Unauthorized(new { error = "Geçersiz e-posta veya şifre." });

        var signInResult = await _signInManager.CheckPasswordSignInAsync(user, dto.Password, lockoutOnFailure: false);
        if (!signInResult.Succeeded)
            return Unauthorized(new { error = "Geçersiz e-posta veya şifre." });

        var token = await _jwtService.GenerateTokenAsync(user);
        var roles = await _userManager.GetRolesAsync(user);

        await _auditService.LogAsync(user.Id, "Login", "Auth", user.Id);

        return Ok(new LoginResponseDto
        {
            Token = token,
            FullName = user.FullName,
            Email = user.Email ?? "",
            Roles = roles.ToList()
        });
    }

    /// <summary>
    /// Mevcut kullanıcı bilgilerini döner.
    /// </summary>
    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId == null) return Unauthorized();

        var user = await _userManager.FindByIdAsync(userId);
        if (user == null) return NotFound(new { error = "Kullanıcı bulunamadı." });

        var roles = await _userManager.GetRolesAsync(user);

        return Ok(new MeResponseDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email ?? "",
            Roles = roles.ToList(),
            CreatedAt = user.CreatedAt
        });
    }
}
