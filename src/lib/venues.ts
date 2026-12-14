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
    keywords: ["kemerburgaz", "kasımpaşa kemerburgaz"],
    fullName: "Kemerburgaz Tesisleri (Kulüp)",
    mapQuery: "Kasımpaşa Kemerburgaz Tesisleri",
    district: "Kemerburgaz / Eyüp / İstanbul",
    address:
      "Mimar Sinan Mah. Bahçeköy Cad. Çatal Çiftlik Sok. No:26 Kemerburgaz / Eyüp / İstanbul",
    lat: 41.1586,
    lng: 28.9125,
  },
  {
    keywords: ["dereağzı", "dereagzi", "lefter"],
    fullName: "Fenerbahçe Dereağzı Lefter Küçükandonyadis Tesisleri",
    mapQuery: "Fenerbahçe Dereağzı Tesisleri",
    district: "Kadıköy / İstanbul",
    address: "Zühtüpaşa Mah., Dereağzı, Kadıköy / İstanbul",
    lat: 40.9806,
    lng: 29.0372,
  },
  {
    keywords: ["florya", "metin oktay"],
    fullName: "Galatasaray Florya Metin Oktay Tesisleri",
    mapQuery: "Florya Metin Oktay Tesisleri",
    district: "Bakırköy / İstanbul",
    address: "Şenlikköy Mah., Florya, Bakırköy / İstanbul",
    lat: 40.9746,
    lng: 28.7955,
  },
  {
    keywords: ["fulya", "hakkı yeten", "hakki yeten"],
    fullName: "BJK Fulya Hakkı Yeten Tesisleri",
    mapQuery: "BJK Fulya Hakkı Yeten Tesisleri",
    district: "Beşiktaş / İstanbul",
    address: "Dikilitaş Mah., Hakkı Yeten Cad., Beşiktaş / İstanbul",
    lat: 41.0558,
    lng: 29.0019,
  },
  {
    keywords: ["vakıfköy", "vakifkoy", "orhan özselek"],
    fullName: "Bursaspor Vakıfköy Orhan Özselek Tesisleri",
    mapQuery: "Vakıfköy Orhan Özselek Tesisleri",
    district: "Yıldırım / Bursa",
    address: "Vakıf Mah., Yıldırım / Bursa",
    lat: 40.2141,
    lng: 29.1187,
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
  const googleMapsUrl =
    lat !== undefined && lng !== undefined
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${query} ${lat},${lng}`)}`
      : `https://www.google.com/maps/search/?api=1&query=${encoded}`;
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
