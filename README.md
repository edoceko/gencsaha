# Genç Saha — TFF Futbol Altyapı Gelişim Ligleri Takip

TFF **U13, U14, U15, U16, U17 Gelişim Ligleri ve U19 PAF Ligi** (tüm gruplar ve kulüpler) için Genç File mimarisiyle birebir uyumlu canlı fikstür, maç sonuçları, puan durumu ve altyapı haber takip uygulaması.

## Sıfır Maliyetli ($0/ay) Mimari
- **Veri Pipeline (`pipeline/scrape_tff.py`):** Sıfır harici Python bağımlılığı (yalnızca stdlib) ile TFF resmi sayfalarındaki tüm 6 kategori ve tüm grupları tarayarak `public/data/snapshot.json` üretir.
- **Otomatik Güncelleme (`.github/workflows/sync-and-deploy.yml`):** GitHub Actions maç günleri 2 saatte bir, hafta içi günde 1 kez TFF'den veriyi çekip build alır ve doğrudan **Firebase Hosting Spark (ücretsiz)** projesine deploy eder.

## Lokal Çalıştırma
```bash
# 1. TFF'den güncel Gelişim Ligleri & U19 PAF verisini çek
npm run sync:tff

# 2. Geliştirme sunucusunu başlat
npm run dev
```
