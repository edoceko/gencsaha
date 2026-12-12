# GençSaha — Kasımpaşa SK Altyapı Gelişim Ligleri Takip

Kasımpaşa SK altyapı velileri için **U13, U14, U15, U16, U17 Gelişim Ligleri ve U19 PAF Ligi** canlı fikstür, puan durumu, ilk 11 kadrolar, gol atanlar, kartlar ve saha harita takip uygulaması.

## Sıfır Maliyetli ($0/ay) Mimari
- **Veri Pipeline (`pipeline/scrape_tff.py`):** Sıfır harici Python bağımlılığı (yalnızca stdlib) ile TFF resmi sayfalarını tarar ve `public/data/snapshot.json` üretir.
- **Otomatik Güncelleme (`.github/workflows/sync-and-deploy.yml`):** Cloud Run veya GCS kullanmaz; GitHub Actions maç günleri 2 saatte bir, hafta içi günde 1 kez TFF'den veriyi çekip build alır ve doğrudan **Firebase Hosting Spark (ücretsiz, kredi kartısız)** projesine deploy eder.

## Lokal Çalıştırma
```bash
# 1. TFF'den güncel Kasımpaşa verisini çek
npm run sync:tff

# 2. Geliştirme sunucusunu başlat
npm run dev
```

## Tek Seferlik Firebase Spark Kurulumu ($0)
1. [Firebase Console](https://console.firebase.google.com) üzerinden **yeni ve ayrı** bir proje oluştur (Spark / Ücretsiz plan — Blaze'e yükseltme).
2. Proje ID'sini `.firebaserc` içine yaz (`gencsaha-spark` yerine kendi proje ID'n).
3. GitHub repo -> **Settings > Secrets and variables > Actions** altında:
   - `FIREBASE_SERVICE_ACCOUNT` (Firebase Console > Project Settings > Service Accounts > Generate new private key JSON)
   - Variable `FIREBASE_PROJECT_ID` (oluşturduğun Spark proje ID'si)
4. **Actions > Sync TFF Data & Deploy** işini manuel tetikle (`Run workflow`) — siten `https://<proje-id>.web.app` adresinde yayında.
