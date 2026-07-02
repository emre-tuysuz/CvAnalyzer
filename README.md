# AI Destekli CV Skorlama ve İş Uyum Analizi

> Bitirme Projesi — Çok kullanıcılı, JWT tabanlı, AI destekli CV-İş uyum analizi MVP'si.

## 🎯 Amaç

Kullanıcıların CV'lerini ve iş ilanlarını sisteme girerek AI (Google Gemini) ile uyum analizi yapmasını sağlayan web uygulaması. Sistem, beceri karşılaştırması, skor hesaplama, öneri üretimi ve PDF rapor dışa aktarımı sunar.

## ✨ Özellikler

- **Kimlik Doğrulama**: Kayıt / Giriş / JWT tabanlı yetkilendirme
- **Rol Tabanlı Erişim**: User ve Admin rolleri
- **CV Yönetimi**: CRUD işlemleri (sadece kendi verileri)
- **İş İlanı Yönetimi**: CRUD işlemleri (sadece kendi verileri)
- **AI Analiz**: Gemini API ile CV-İlan uyum analizi
- **Skor Hesaplama**: Beceri eşleştirme bazlı (0-100)
- **PDF Rapor**: QuestPDF ile detaylı analiz raporu
- **Denetim Kayıtları**: Kullanıcı işlem logları (Audit Trail)
- **Admin Paneli**: Kullanıcı listesi görüntüleme
- **Responsive UI**: Bootstrap 5 + koyu modern tema

## 🏗️ Mimari

```
Tek katmanlı sade mimari:
┌─────────────────┐    ┌───────────────┐    ┌──────────────┐
│  Frontend (SPA) │───▶│ ASP.NET Core  │───▶│  PostgreSQL  │
│  HTML/CSS/JS    │    │   8 Web API   │    │   (EF Core)  │
│  Bootstrap 5    │    │               │    └──────────────┘
└─────────────────┘    │  + Gemini AI  │
                       └───────────────┘
```

## 🔒 Güvenlik

| Özellik | Uygulama |
|---------|----------|
| Şifre politikası | Min 8 karakter + büyük/küçük harf + rakam |
| Kimlik doğrulama | JWT Bearer Token (24 saat) |
| Yetkilendirme | Role-based (User, Admin) |
| CORS | Sadece frontend origin |
| Rate Limiting | Auth endpointleri: 10 istek/dakika |
| IDOR koruması | Her endpoint'te UserId kontrolü |
| Input doğrulama | DataAnnotations (DTO seviyesi) |
| Hata yönetimi | Global exception middleware |

## 📁 Proje Yapısı

```
bitirme-2.1/
├── backend/
│   ├── Controllers/          # API endpoint'leri
│   ├── Entities/             # Veritabanı modelleri
│   ├── Dtos/                 # Veri transfer nesneleri
│   ├── Data/                 # DbContext + Seed
│   ├── Services/             # İş mantığı (AI, Analiz, PDF, Audit)
│   ├── Auth/                 # JWT token servisi
│   ├── Middleware/            # Exception handler
│   ├── Program.cs            # Uygulama giriş noktası
│   ├── appsettings.*.json    # Yapılandırma
│   └── .env.example          # Ortam değişkenleri örneği
├── frontend/
│   ├── *.html                # Sayfalar (10 adet)
│   ├── css/style.css         # Özel stiller
│   └── js/                   # Sayfa mantıkları
└── README.md
```

## 🚀 Kurulum

### Ön Gereksinimler
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [PostgreSQL 14+](https://www.postgresql.org/download/)
- [Google Gemini API Key](https://aistudio.google.com/apikey)
- (Opsiyonel) VS Code + Live Server eklentisi

### 1. Veritabanını Oluşturun

```sql
CREATE DATABASE cvanalyzer;
```

### 2. Backend Yapılandırması

```bash
cd backend
```

`appsettings.Development.json` dosyasını düzenleyin:
- `ConnectionStrings:DefaultConnection` → PostgreSQL bağlantınız
- `Gemini:ApiKey` → Gemini API anahtarınız
- `Jwt:Secret` → Güvenli bir anahtar (min 32 karakter)
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` → İlk admin hesabı

### 3. EF Core Migration + Çalıştırma

```bash
# EF Core tool (ilk kez)
dotnet tool install --global dotnet-ef

# Migration oluştur
dotnet ef migrations add InitialCreate

# Veritabanını güncelle
dotnet ef database update

# Uygulamayı başlat
dotnet run
```

API varsayılan: `http://localhost:5000`  
Swagger UI: `http://localhost:5000/swagger`

### 4. Frontend

`frontend/` klasöründe Live Server başlatın (Port: 5500):

VS Code: Sağ tık → "Open with Live Server"

veya:
```bash
cd frontend
python -m http.server 5500
```

Frontend: `http://localhost:5500`

## 📡 Endpoint Listesi

### Auth
| Method | Endpoint | Açıklama |
|--------|----------|----------|
| POST | `/api/auth/register` | Yeni kullanıcı kaydı |
| POST | `/api/auth/login` | Giriş + JWT token |
| GET | `/api/auth/me` | Mevcut kullanıcı bilgisi |

### Admin
| Method | Endpoint | Açıklama |
|--------|----------|----------|
| GET | `/api/admin/users` | Kullanıcı listesi (Admin) |

### CV
| Method | Endpoint | Açıklama |
|--------|----------|----------|
| GET | `/api/cvs` | CV listesi |
| POST | `/api/cvs` | Yeni CV |
| PUT | `/api/cvs/{id}` | CV güncelle |
| DELETE | `/api/cvs/{id}` | CV sil |

### İş İlanları
| Method | Endpoint | Açıklama |
|--------|----------|----------|
| GET | `/api/jobs` | İlan listesi |
| POST | `/api/jobs` | Yeni ilan |
| PUT | `/api/jobs/{id}` | İlan güncelle |
| DELETE | `/api/jobs/{id}` | İlan sil |

### Analiz
| Method | Endpoint | Açıklama |
|--------|----------|----------|
| POST | `/api/analyses` | Yeni analiz (AI) |
| GET | `/api/analyses` | Analiz listesi |
| GET | `/api/analyses/{id}` | Analiz detayı |
| GET | `/api/analyses/{id}/pdf` | PDF rapor indir |

### Denetim
| Method | Endpoint | Açıklama |
|--------|----------|----------|
| GET | `/api/audit/my?page=1&pageSize=20` | Kendi loglarım |

## 📋 Örnek Request/Response

### Register
```json
// POST /api/auth/register
{
  "fullName": "Ahmet Yılmaz",
  "email": "ahmet@email.com",
  "password": "Test1234"
}
// Response: { "message": "Kayıt başarılı." }
```

### Login
```json
// POST /api/auth/login
{
  "email": "ahmet@email.com",
  "password": "Test1234"
}
// Response:
{
  "token": "eyJhbGciOiJIUzI1NiI...",
  "fullName": "Ahmet Yılmaz",
  "email": "ahmet@email.com",
  "roles": ["User"]
}
```

### Yeni Analiz
```json
// POST /api/analyses (Authorization: Bearer <token>)
{
  "cvId": "3fa85f64-...",
  "jobId": "a1b2c3d4-..."
}
// Response:
{
  "id": "f7e8d9c0-...",
  "score": 72,
  "matchedSkills": ["python", "sql", "docker"],
  "missingSkills": ["kubernetes", "aws"],
  "suggestions": ["Kubernetes sertifikası alın", ...],
  "explanation": "CV, iş ilanındaki gereksinimlerin...",
  ...
}
```

## 🔮 Gelecek Geliştirmeler

1. **Refresh Token**: JWT yenileme mekanizması, daha güvenli oturum yönetimi
2. **PDF Template Özelleştirme**: Farklı rapor şablonları, logo ve marka desteği
3. **Embedding Tabanlı Eşleştirme**: Skill kelime benzerliği için vektör embedding kullanımı
4. **Dosya Yükleme (PDF→Text)**: CV'yi PDF olarak yükleyip otomatik metin çıkarma
5. **Admin Audit Görünümü**: Admin paneline tüm kullanıcıların denetim kayıtlarını görme
6. **E-posta Doğrulama**: Kayıt sonrası e-posta onayı akışı
7. **Çoklu AI Provider Desteği**: OpenAI, Anthropic gibi alternatif AI sağlayıcıları

## 🛠️ Teknolojiler

- **Backend**: ASP.NET Core 8, C#
- **Auth**: ASP.NET Core Identity + JWT
- **ORM**: Entity Framework Core 8
- **DB**: PostgreSQL
- **AI**: Google Gemini API
- **PDF**: QuestPDF
- **Frontend**: HTML5 + CSS3 + Vanilla JavaScript
- **UI Framework**: Bootstrap 5

---

**Geliştirici Notu**: Bu proje bir bitirme projesi MVP'sidir. Üretim ortamı için ek güvenlik önlemleri ve performans optimizasyonları gereklidir.
