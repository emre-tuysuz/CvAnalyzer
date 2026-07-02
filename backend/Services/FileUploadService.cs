using System.Text;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using iText.Kernel.Pdf;
using iText.Kernel.Pdf.Canvas.Parser;
using iText.Kernel.Pdf.Canvas.Parser.Listener;

namespace CvAnalyzer.Api.Services;

/// <summary>
/// PDF ve DOCX dosyalarından metin çıkaran servis.
/// </summary>
public class FileUploadService
{
    private readonly ILogger<FileUploadService> _logger;

    // Maksimum dosya boyutu: 5 MB
    public const long MaxFileSize = 5 * 1024 * 1024;

    // İzin verilen dosya uzantıları
    public static readonly string[] AllowedExtensions = { ".pdf", ".docx" };

    public FileUploadService(ILogger<FileUploadService> logger)
    {
        _logger = logger;
    }

    /// <summary>
    /// Yüklenen dosyayı doğrular ve metin çıkarır.
    /// </summary>
    public async Task<string> ExtractTextAsync(Stream fileStream, string fileName)
    {
        var extension = Path.GetExtension(fileName).ToLowerInvariant();

        if (!AllowedExtensions.Contains(extension))
            throw new InvalidOperationException(
                $"Desteklenmeyen dosya formatı: {extension}. Sadece PDF ve DOCX desteklenir.");

        return await Task.Run(() => extension switch
        {
            ".pdf" => ExtractFromPdf(fileStream),
            ".docx" => ExtractFromDocx(fileStream),
            _ => throw new InvalidOperationException("Desteklenmeyen dosya formatı.")
        });
    }

    /// <summary>
    /// PDF dosyasından metin çıkarır (iText7 kullanarak).
    /// </summary>
    private string ExtractFromPdf(Stream stream)
    {
        try
        {
            var sb = new StringBuilder();

            using var memoryStream = new MemoryStream();
            stream.CopyTo(memoryStream);
            memoryStream.Position = 0;

            using var pdfReader = new PdfReader(memoryStream);
            using var pdfDoc = new PdfDocument(pdfReader);

            for (int i = 1; i <= pdfDoc.GetNumberOfPages(); i++)
            {
                var page = pdfDoc.GetPage(i);
                var strategy = new SimpleTextExtractionStrategy();
                var text = PdfTextExtractor.GetTextFromPage(page, strategy);

                if (!string.IsNullOrWhiteSpace(text))
                {
                    sb.AppendLine(text);
                }
            }

            var result = sb.ToString().Trim();
            if (string.IsNullOrWhiteSpace(result))
                throw new InvalidOperationException("PDF dosyasından metin çıkarılamadı. Dosya görüntü tabanlı olabilir.");

            _logger.LogInformation("PDF'den {Length} karakter metin çıkarıldı.", result.Length);
            return result;
        }
        catch (InvalidOperationException)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "PDF metin çıkarma hatası.");
            throw new InvalidOperationException("PDF dosyası okunamadı. Dosyanın geçerli bir PDF olduğundan emin olun.");
        }
    }

    /// <summary>
    /// DOCX dosyasından metin çıkarır (OpenXml kullanarak).
    /// </summary>
    private string ExtractFromDocx(Stream stream)
    {
        try
        {
            var memoryStream = new MemoryStream();
            stream.CopyTo(memoryStream);
            memoryStream.Position = 0;

            using var doc = WordprocessingDocument.Open(memoryStream, false);
            var body = doc.MainDocumentPart?.Document?.Body;

            if (body == null)
                throw new InvalidOperationException("DOCX dosyası boş veya okunamıyor.");

            var sb = new StringBuilder();

            foreach (var paragraph in body.Elements<Paragraph>())
            {
                var text = paragraph.InnerText;
                if (!string.IsNullOrWhiteSpace(text))
                    sb.AppendLine(text);
            }

            var result = sb.ToString().Trim();
            if (string.IsNullOrWhiteSpace(result))
                throw new InvalidOperationException("DOCX dosyasından metin çıkarılamadı.");

            _logger.LogInformation("DOCX'den {Length} karakter metin çıkarıldı.", result.Length);
            return result;
        }
        catch (InvalidOperationException)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "DOCX metin çıkarma hatası.");
            throw new InvalidOperationException("DOCX dosyası okunamadı. Dosyanın geçerli bir Word belgesi olduğundan emin olun.");
        }
    }
}
