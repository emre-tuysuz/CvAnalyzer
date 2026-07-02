using System.Net;
using System.Text.Json;

namespace CvAnalyzer.Api.Middleware;

/// <summary>
/// Global hata yakalama middleware'i — tüm beklenmeyen hataları yakalar.
/// </summary>
public class ExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionMiddleware> _logger;

    public ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (KeyNotFoundException ex)
        {
            _logger.LogWarning(ex, "Kaynak bulunamadı.");
            await WriteErrorResponse(context, HttpStatusCode.NotFound, ex.Message);
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogWarning(ex, "Yetkisiz erişim.");
            await WriteErrorResponse(context, HttpStatusCode.Forbidden, "Bu işlem için yetkiniz yok.");
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(ex, "Geçersiz işlem.");
            await WriteErrorResponse(context, HttpStatusCode.BadRequest, ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Beklenmeyen hata oluştu.");
            await WriteErrorResponse(context, HttpStatusCode.InternalServerError,
                "Sunucuda beklenmeyen bir hata oluştu.");
        }
    }

    private static async Task WriteErrorResponse(HttpContext context, HttpStatusCode code, string message)
    {
        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)code;

        var response = JsonSerializer.Serialize(new { error = message });
        await context.Response.WriteAsync(response);
    }
}
