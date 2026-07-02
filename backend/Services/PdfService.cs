using System.Text.Json;
using CvAnalyzer.Api.Entities;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace CvAnalyzer.Api.Services;

/// <summary>
/// QuestPDF ile analiz raporu PDF'i üreten servis.
/// </summary>
public class PdfService
{
    /// <summary>
    /// Analiz entity'sinden PDF byte dizisi oluşturur.
    /// </summary>
    public byte[] GenerateAnalysisReport(Analysis analysis)
    {
        var matched = JsonSerializer.Deserialize<List<string>>(analysis.MatchedSkills) ?? new();
        var missing = JsonSerializer.Deserialize<List<string>>(analysis.MissingSkills) ?? new();
        var suggestions = JsonSerializer.Deserialize<List<string>>(analysis.Suggestions) ?? new();

        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(40);
                page.DefaultTextStyle(x => x.FontSize(11));

                // Üst bilgi
                page.Header().Column(col =>
                {
                    col.Item().Text("CV-İş Uyum Analizi Raporu")
                        .FontSize(22).Bold().FontColor(Colors.Blue.Darken2);
                    col.Item().PaddingTop(5).LineHorizontal(2).LineColor(Colors.Blue.Darken2);
                });

                // İçerik
                page.Content().PaddingTop(15).Column(col =>
                {
                    // Kullanıcı bilgileri
                    col.Item().Text($"Kullanıcı: {analysis.User?.FullName ?? "—"}").FontSize(12);
                    col.Item().Text($"E-posta: {analysis.User?.Email ?? "—"}").FontSize(12);
                    col.Item().PaddingTop(10);

                    // CV ve İş bilgileri
                    col.Item().Text($"CV: {analysis.Cv?.Title ?? "—"}").FontSize(12).Bold();
                    col.Item().Text($"İş İlanı: {analysis.Job?.Title ?? "—"} — {analysis.Job?.Company ?? "—"}")
                        .FontSize(12).Bold();
                    col.Item().PaddingTop(10);

                    // Skor
                    col.Item().Background(Colors.Grey.Lighten3).Padding(15).Column(scoreCol =>
                    {
                        scoreCol.Item().Text("UYUM SKORU").FontSize(14).Bold();
                        scoreCol.Item().Text($"{analysis.Score} / 100")
                            .FontSize(28).Bold()
                            .FontColor(analysis.Score >= 70 ? Colors.Green.Darken2 :
                                       analysis.Score >= 40 ? Colors.Orange.Darken2 :
                                       Colors.Red.Darken2);
                    });
                    col.Item().PaddingTop(15);

                    // Eşleşen Beceriler
                    col.Item().Text("Eşleşen Beceriler").FontSize(14).Bold().FontColor(Colors.Green.Darken2);
                    if (matched.Any())
                    {
                        foreach (var skill in matched)
                            col.Item().PaddingLeft(15).Text($"✓ {skill}").FontSize(11);
                    }
                    else
                    {
                        col.Item().PaddingLeft(15).Text("Eşleşen beceri bulunamadı.").Italic();
                    }
                    col.Item().PaddingTop(10);

                    // Eksik Beceriler
                    col.Item().Text("Eksik Beceriler").FontSize(14).Bold().FontColor(Colors.Red.Darken2);
                    if (missing.Any())
                    {
                        foreach (var skill in missing)
                            col.Item().PaddingLeft(15).Text($"✗ {skill}").FontSize(11);
                    }
                    else
                    {
                        col.Item().PaddingLeft(15).Text("Eksik beceri yok.").Italic();
                    }
                    col.Item().PaddingTop(10);

                    // Açıklama
                    col.Item().Text("Açıklama").FontSize(14).Bold();
                    col.Item().PaddingLeft(15).Text(analysis.Explanation).FontSize(11);
                    col.Item().PaddingTop(10);

                    // Öneriler
                    col.Item().Text("Öneriler").FontSize(14).Bold().FontColor(Colors.Blue.Darken2);
                    for (int i = 0; i < suggestions.Count; i++)
                    {
                        col.Item().PaddingLeft(15).Text($"{i + 1}. {suggestions[i]}").FontSize(11);
                    }
                });

                // Alt bilgi
                page.Footer().AlignCenter().Column(col =>
                {
                    col.Item().LineHorizontal(1).LineColor(Colors.Grey.Lighten1);
                    col.Item().PaddingTop(5).Text($"Oluşturulma Tarihi: {analysis.CreatedAt:dd.MM.yyyy HH:mm}")
                        .FontSize(9).FontColor(Colors.Grey.Medium);
                    col.Item().Text("CV Analyzer — AI Destekli CV Skorlama Sistemi")
                        .FontSize(9).FontColor(Colors.Grey.Medium);
                });
            });
        });

        return document.GeneratePdf();
    }
}
