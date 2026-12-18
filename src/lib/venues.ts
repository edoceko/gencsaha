export interface VenueInfo {
  rawName: string;
  fullName: string;
  mapQuery: string;
  district: string;
  address: string;
  lat?: number;
  lng?: number;
  googleMapsUrl: string;
  appleMapsUrl: string;
  yandexMapsUrl: string;
}

interface VenueCatalogEntry {
  keywords: string[];
  fullName: string;
  mapQuery: string;
  district: string;
  address: string;
  lat: number;
  lng: number;
}

const VENUE_CATALOG: VenueCatalogEntry[] = [
  {
    keywords: [
      "kasımpaşa kemerburgaz",
      "kasımpaşaspor kemerburgaz",
      "kemerburgaz tesisleri",
    ],
    fullName: "Kemerburgaz Tesisleri (Kulüp)",
    mapQuery:
      "Kasımpaşa Spor Kulübü Kemerburgaz Tesisleri, Eyüpsultan, İstanbul",
    district: "Kemerburgaz / Eyüp / İstanbul",
    address:
      "Mimar Sinan Mah. Bahçeköy Cad. Çatal Çiftlik Sok. No:26 Kemerburgaz / Eyüp / İstanbul",
    lat: 41.15667,
    lng: 28.92139,
  },
  {
    keywords: ["dereağzı", "dereagzi", "lefter"],
    fullName: "Fenerbahçe Dereağzı Lefter Küçükandonyadis Tesisleri",
    mapQuery:
      "Fenerbahçe Dereağzı Lefter Küçükandonyadis Tesisleri, Kadıköy, İstanbul",
    district: "Kadıköy / İstanbul",
    address: "Zühtüpaşa Mah., Dereağzı, Kadıköy / İstanbul",
    lat: 40.98333,
    lng: 29.03611,
  },
  {
    keywords: ["florya", "metin oktay"],
    fullName: "Galatasaray Florya Metin Oktay Tesisleri",
    mapQuery: "Florya Metin Oktay Tesisleri, Bakırköy, İstanbul",
    district: "Bakırköy / İstanbul",
    address: "Şenlikköy Mah., Florya, Bakırköy / İstanbul",
    lat: 40.97477,
    lng: 28.79957,
  },
  {
    keywords: ["fulya", "hakkı yeten", "hakki yeten"],
    fullName: "BJK Fulya Hakkı Yeten Tesisleri",
    mapQuery: "BJK Fulya Hakkı Yeten Tesisleri, Beşiktaş, İstanbul",
    district: "Beşiktaş / İstanbul",
    address: "Dikilitaş Mah., Hakkı Yeten Cad., Beşiktaş / İstanbul",
    lat: 41.05294,
    lng: 29.0013,
  },
  {
    keywords: ["vakıfköy", "vakifkoy", "orhan özselek"],
    fullName: "Bursaspor Vakıfköy Orhan Özselek Tesisleri",
    mapQuery: "Bursaspor Vakıfköy Orhan Özselek Tesisleri, Yıldırım, Bursa",
    district: "Yıldırım / Bursa",
    address: "Vakıf Mah., Yıldırım / Bursa",
    lat: 40.21432,
    lng: 29.15846,
  },
];

function normalizeText(value: string): string {
  return value
    .toLocaleLowerCase("tr")
    .replace(/\s+/g, " ")
    .trim();
}

function buildMapUrls(query: string, lat?: number, lng?: number) {
  const encoded = encodeURIComponent(query);
  // Google Maps URLs expect either a place name/address OR lat,lng — never both concatenated.
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encoded}`;
  const appleMapsUrl =
    lat !== undefined && lng !== undefined
      ? `https://maps.apple.com/?q=${encoded}&ll=${lat},${lng}`
      : `https://maps.apple.com/?q=${encoded}`;
  const yandexMapsUrl =
    lat !== undefined && lng !== undefined
      ? `https://yandex.com.tr/maps/?pt=${lng},${lat}&z=16&text=${encoded}`
      : `https://yandex.com.tr/maps/?text=${encoded}`;

  return { googleMapsUrl, appleMapsUrl, yandexMapsUrl };
}

function cleanTruncatedVenueName(raw: string): string {
  let s = raw.trim().replace(/\s+/g, " ");
  // Fix common 50-char TFF truncations
  s = s.replace(/\bÇİM SAH$/i, "ÇİM SAHA");
  s = s.replace(/\bSENTETİK SAH$/i, "SENTETİK SAHA");
  s = s.replace(/\bSAHA-ERZUR$/i, "SAHA (ERZURUM)");
  s = s.replace(/\bSAHA-İST$/i, "SAHA (İSTANBUL)");
  s = s.replace(/\bTESİSLERİ\s*1\s*NOLU\s*ÇİM\s*SAH$/i, "TESİSLERİ 1 NOLU ÇİM SAHA");
  s = s.replace(/\bTESİSLERİ\s*2\s*NOLU\s*ÇİM\s*SAH$/i, "TESİSLERİ 2 NOLU ÇİM SAHA");
  s = s.replace(/\bSTADYUM$/i, "STADYUMU");
  s = s.replace(/\bMERK\./gi, "MERKEZİ");

  // If mostly uppercase (as TFF sends), convert to clean Turkish Title Case
  const letters = s.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, "");
  const upperCount = (s.match(/[A-ZÇĞİÖŞÜ]/g) ?? []).length;
  if (letters.length > 0 && upperCount / letters.length > 0.7) {
    s = s
      .split(" ")
      .map((tok) => {
        if (/^(BJK|GS|FB|İBB|SK|FK|A\.Ş\.)$/i.test(tok)) return tok.toUpperCase();
        const lower = tok.toLocaleLowerCase("tr");
        if (!lower) return "";
        return lower[0].toLocaleUpperCase("tr") + lower.slice(1);
      })
      .join(" ");
  }
  return s;
}

export function resolveVenueInfo(
  venueName: string | null | undefined
): VenueInfo | null {
  const raw = venueName?.trim() ?? "";
  if (!raw || raw === "-" || /belirlenecek/i.test(raw)) {
    return null;
  }

  const norm = normalizeText(raw);
  for (const entry of VENUE_CATALOG) {
    if (entry.keywords.some((kw) => norm.includes(normalizeText(kw)))) {
      return {
        rawName: raw,
        fullName: entry.fullName,
        mapQuery: entry.mapQuery,
        district: entry.district,
        address: entry.address,
        lat: entry.lat,
        lng: entry.lng,
        ...buildMapUrls(entry.mapQuery, entry.lat, entry.lng),
      };
    }
  }

  const cleaned = cleanTruncatedVenueName(raw);
  const query = `${cleaned} Futbol Sahası`;
  return {
    rawName: raw,
    fullName: cleaned,
    mapQuery: query,
    district: "Türkiye",
    address: cleaned,
    ...buildMapUrls(query),
  };
}
