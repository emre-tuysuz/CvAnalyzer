using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace CvAnalyzer.Api.Services;

/// <summary>
/// AI yanıt modeli — Gemini'den dönen JSON yapısı.
/// </summary>
public class AiAnalysisResult
{
    // Eski alanlar (geriye uyumluluk)
    public List<string> CvSkills { get; set; } = new();
    public List<string> JobSkills { get; set; } = new();

    // Yeni alanlar: teknik vs genel ayrımı
    public List<string> CvTechSkills { get; set; } = new();
    public List<string> JobTechSkills { get; set; } = new();
    public List<string> JobGeneralSkills { get; set; } = new();

    public string ShortExplanation { get; set; } = string.Empty;
    public List<string> Suggestions { get; set; } = new();
}

/// <summary>
/// Google Gemini API ile CV-iş analizi yapan servis.
/// </summary>
public class AiService
{
    private readonly HttpClient _http;
    private readonly string _apiKey;
    private readonly ILogger<AiService> _logger;

    public AiService(HttpClient http, IConfiguration config, ILogger<AiService> logger)
    {
        _http = http;
        _apiKey = config["Gemini:ApiKey"] ?? throw new InvalidOperationException("Gemini:ApiKey yapılandırılmamış.");
        _logger = logger;
    }

    public async Task<AiAnalysisResult> AnalyzeAsync(string cvText, string jobText)
    {
        var prompt = BuildPrompt(cvText, jobText);

        var model = "gemini-2.5-flash";
        var url = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={_apiKey}";

        const int maxRetries = 3;

        for (int attempt = 1; attempt <= maxRetries; attempt++)
        {
            var requestBody = new
            {
                contents = new[]
                {
                    new
                    {
                        parts = new[]
                        {
                            new { text = prompt }
                        }
                    }
                },
                generationConfig = new
                {
                    temperature = 0.3,
                    maxOutputTokens = 8192,
                    thinkingConfig = new
                    {
                        thinkingBudget = 1024
                    }
                }
            };

            var json = JsonSerializer.Serialize(requestBody);
            var content = new StringContent(json, Encoding.UTF8, "application/json");

            var response = await _http.PostAsync(url, content);
            var responseText = await response.Content.ReadAsStringAsync();

            // Rate limit (429) → bekle ve tekrar dene
            if (response.StatusCode == System.Net.HttpStatusCode.TooManyRequests)
            {
                if (attempt < maxRetries)
                {
                    // Gemini'nin önerdiği bekleme süresini al, yoksa 15 sn bekle
                    var waitSeconds = ExtractRetryDelay(responseText) ?? 15;
                    _logger.LogWarning(
                        "Gemini rate limit (deneme {Attempt}/{Max}). {Wait} saniye bekleniyor...",
                        attempt, maxRetries, waitSeconds);
                    await Task.Delay(TimeSpan.FromSeconds(waitSeconds));
                    continue;
                }

                _logger.LogError("Gemini rate limit aşıldı, {Max} deneme sonrası başarısız.", maxRetries);
                throw new InvalidOperationException(
                    "AI servisi şu an yoğun. Lütfen birkaç dakika sonra tekrar deneyin.");
            }

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("Gemini API hatası: {Status} - {Body}", response.StatusCode, responseText);
                throw new InvalidOperationException("AI servisinden yanıt alınamadı.");
            }

            // Gemini yanıtından text kısmını çıkar
            var aiText = ExtractTextFromGeminiResponse(responseText);

            // JSON parse
            return ParseAiResponse(aiText);
        }

        throw new InvalidOperationException("AI servisinden yanıt alınamadı.");
    }

    /// <summary>
    /// Gemini hata yanıtından retryDelay süresini (saniye) çıkarır.
    /// </summary>
    private int? ExtractRetryDelay(string responseJson)
    {
        try
        {
            using var doc = JsonDocument.Parse(responseJson);
            if (doc.RootElement.TryGetProperty("error", out var error) &&
                error.TryGetProperty("details", out var details))
            {
                foreach (var detail in details.EnumerateArray())
                {
                    if (detail.TryGetProperty("retryDelay", out var delay))
                    {
                        var delayStr = delay.GetString() ?? "";
                        // "41s" → 41
                        if (delayStr.EndsWith("s") &&
                            int.TryParse(delayStr[..^1], out var seconds))
                        {
                            return seconds;
                        }
                    }
                }
            }
        }
        catch { /* parse hatası olursa varsayılan süre kullan */ }
        return null;
    }

    private string BuildPrompt(string cvText, string jobText)
    {
        return @$"Sen deneyimli bir kariyer danışmanısın ve CV analiz uzmanısın. Aşağıdaki CV ve iş ilanını dikkatlice ve DERIN düşünerek analiz et.

SADECE aşağıdaki JSON formatında yanıt ver, başka hiçbir şey yazma:
{{
  ""cvTechSkills"": [""teknoloji1"", ""teknoloji2""],
  ""jobTechSkills"": [""teknoloji1"", ""teknoloji2""],
  ""jobGeneralSkills"": [""genel_sart1"", ""genel_sart2""],
  ""shortExplanation"": ""1-2 paragraf açıklama"",
  ""suggestions"": [""öneri1"", ""öneri2"", ""öneri3"", ""öneri4"", ""öneri5""]
}}

ÖNEMLİ KURALLAR:

BECERİ ÇIKARIMI:
- cvTechSkills: CV'den çıkarılacak TEKNİK beceriler. Sadece doğrudan yazılanları değil, projelerden ve deneyimlerden ÇIKARILABİLEN becerileri de ekle.
  Örneğin: CV'de ""ASP.NET Core ile Web API geliştirdim"" yazıyorsa → C#, .NET, ASP.NET Core, REST API, Web API hepsi birer beceridir.
  Örneğin: CV'de ""React ile frontend geliştirdim"" yazıyorsa → React, JavaScript, HTML, CSS, Frontend Development hepsi birer beceridir.
  Örneğin: CV'de ""PostgreSQL veritabanı kullandım"" yazıyorsa → PostgreSQL, SQL, Veritabanı Yönetimi hepsi birer beceridir.
- jobTechSkills: İş ilanındaki TEKNİK gereksinimler — teknolojiler, araçlar, diller, frameworkler. Mezuniyet, deneyim yılı gibi genel şartları BURAYA KOYMA.
- jobGeneralSkills: İş ilanındaki GENEL şartlar — mezuniyet, deneyim yılı, askerlik, yaş, ehliyet gibi teknik OLMAYAN şartlar.

TERMİNOLOJİ NORMALİZASYONU:
- CV ve ilanda aynı teknoloji farklı isimle geçiyorsa, HER İKİ listeye de AYNI İSMİ yaz.
  Örneğin: CV'de ""MSSQL"" ve ilanda ""Microsoft SQL Server"" varsa, her ikisine de ""Microsoft SQL Server"" yaz.
  Örneğin: CV'de ""React"" ve ilanda ""React.js"" varsa, her ikisine de ""React"" yaz.
  Örneğin: CV'de ""JS"" ve ilanda ""JavaScript"" varsa, her ikisine de ""JavaScript"" yaz.
  Örneğin: CV'de ""Postgres"" ve ilanda ""PostgreSQL"" varsa, her ikisine de ""PostgreSQL"" yaz.

DİĞER KURALLAR:
- shortExplanation: CV'nin ilana teknik uyumunu analiz et. Eşleşen ve eksik TEKNİK becerileri vurgula. Türkçe yaz.
- suggestions: Teknik uyumu artırmak için 5 somut öneri ver. Türkçe yaz.
- Bir teknoloji CV'de varsa veya projelerinden anlaşılıyorsa, cvTechSkills'e KESİNLİKLE ekle.
- Sadece düz JSON döndür. Markdown, code fence veya ek açıklama KULLANMA.

--- DATA: CV ---
{cvText}
--- END CV ---

--- DATA: JOB POSTING ---
{jobText}
--- END JOB POSTING ---";
    }

    private string ExtractTextFromGeminiResponse(string responseJson)
    {
        _logger.LogDebug("Gemini ham yanıt: {Response}", responseJson);

        using var doc = JsonDocument.Parse(responseJson);
        var root = doc.RootElement;

        if (root.TryGetProperty("candidates", out var candidates) &&
            candidates.GetArrayLength() > 0)
        {
            var firstCandidate = candidates[0];
            if (firstCandidate.TryGetProperty("content", out var contentEl) &&
                contentEl.TryGetProperty("parts", out var parts) &&
                parts.GetArrayLength() > 0)
            {
                // Gemini 2.5 "thinking" modeli: thought:true olan partları atla
                foreach (var part in parts.EnumerateArray())
                {
                    // thought:true olan partları atla
                    if (part.TryGetProperty("thought", out var thought) &&
                        thought.GetBoolean())
                    {
                        continue;
                    }

                    if (part.TryGetProperty("text", out var textEl))
                    {
                        var text = textEl.GetString();
                        if (!string.IsNullOrWhiteSpace(text))
                            return text;
                    }
                }

                // Eğer tüm partlar thought ise, son part'ın text'ini al
                var lastPart = parts[parts.GetArrayLength() - 1];
                if (lastPart.TryGetProperty("text", out var lastText))
                    return lastText.GetString() ?? "";
            }
        }

        throw new InvalidOperationException("AI yanıtı beklenen formatta değil.");
    }

    private AiAnalysisResult ParseAiResponse(string text)
    {
        _logger.LogDebug("Parse edilecek AI text: {Text}", text);

        // 1) Markdown code fence varsa içini çıkar (```json ... ``` veya ``` ... ```)
        var fenceMatch = Regex.Match(text, @"```(?:json)?\s*\n?(.*?)\n?```", RegexOptions.Singleline);
        if (fenceMatch.Success)
        {
            text = fenceMatch.Groups[1].Value.Trim();
        }
        else
        {
            // 2) Code fence yoksa metin içinden JSON nesnesini bul
            var jsonMatch = Regex.Match(text, @"\{.*\}", RegexOptions.Singleline);
            if (jsonMatch.Success)
            {
                text = jsonMatch.Value.Trim();
            }
        }

        var options = new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        };

        try
        {
            var result = JsonSerializer.Deserialize<AiAnalysisResult>(text, options);
            if (result == null)
                throw new InvalidOperationException("AI yanıtı beklenen formatta değil.");
            return result;
        }
        catch (JsonException ex)
        {
            _logger.LogError("JSON parse hatası. Text: {Text}, Hata: {Error}", text, ex.Message);
            throw new InvalidOperationException("AI yanıtı beklenen JSON formatında değil.");
        }
    }
}
