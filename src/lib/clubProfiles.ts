export interface ClubProfileInfo {
  canonicalName: string;
  founded?: string;
  colors?: string;
  district?: string;
  homeVenue?: string;
  history: string;
  academyNote: string;
}

function normalizeClubKey(name: string): string {
  return name
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts a normalized root club key so different age-group squads
 * of the same club ("Beşiktaş A.Ş.", "Fenerbahçe A.Ş.", "Kasımpaşa A.Ş.")
 * group cleanly together in TeamDetailView.
 */
export function getClubRootKey(teamName: string): string {
  let s = teamName.trim();
  s = s.replace(/\s+-\s*\(Çekildi\)$/i, "");
  s = s.replace(/^\(H\)\s*-\s*/i, "");
  s = s.replace(
    /\s+(A\.Ş\.|A\.Ş|F\.K\.|FK|S\.K\.|SK|Futbol\s+Kulübü|Spor\s+Kulübü|Spor\s+Faaliyetleri\s+A\.Ş\.|Futbol\s+SK)$/i,
    ""
  );
  const norm = normalizeClubKey(s);

  if (norm.includes("fenerbahce")) return "fenerbahce";
  if (norm.includes("galatasaray")) return "galatasaray";
  if (norm.includes("besiktas")) return "besiktas";
  if (norm.includes("trabzonspor")) return "trabzonspor";
  if (norm.includes("kasimpasa")) return "kasimpasa";
  if (norm.includes("basaksehir") && !norm.includes("samlar")) return "basaksehir";
  if (norm.includes("bursaspor")) return "bursaspor";
  if (norm.includes("altinordu")) return "altinordu";
  if (norm.includes("goztepe")) return "goztepe";
  if (norm.includes("eyupspor")) return "eyupspor";
  if (norm.includes("karagumruk")) return "karagumruk";
  if (norm.includes("konyaspor")) return "konyaspor";
  if (norm.includes("antalyaspor")) return "antalyaspor";
  if (norm.includes("samsunspor")) return "samsunspor";
  if (norm.includes("kocaelispor")) return "kocaelispor";
  if (norm.includes("istanbulspor")) return "istanbulspor";
  if (norm.includes("umraniyespor")) return "umraniyespor";
  if (norm.includes("pendikspor")) return "pendikspor";
  if (norm.includes("sariyer")) return "sariyer";

  return norm;
}

const KNOWN_CLUB_PROFILES: Record<string, ClubProfileInfo> = {
  fenerbahce: {
    canonicalName: "Fenerbahçe A.Ş.",
    founded: "1907",
    colors: "Sarı - Lacivert",
    district: "Kadıköy, İstanbul",
    homeVenue: "Fenerbahçe Dereağzı Lefter Küçükandonyadis Tesisleri",
    history:
      "1907 yılında Kadıköy'de kurulan Fenerbahçe Spor Kulübü, Türk futbolunun en köklü çınarlarından biridir. Süper Lig, Türkiye Kupası ve uluslararası arenadaki başarılarının yanı sıra Türk futboluna sayısız milli futbolcu yetiştirmiştir.",
    academyNote:
      "Dereağzı Tesisleri merkezli Futbol Akademisi ile TFF U19 PAF Ligi ve U13–U17 Gelişim Liglerinin tamamında şampiyonluk mücadelesi vermektedir.",
  },
  galatasaray: {
    canonicalName: "Galatasaray A.Ş.",
    founded: "1905",
    colors: "Sarı - Kırmızı",
    district: "Sarıyer / Florya, İstanbul",
    homeVenue: "Florya Metin Oktay Tesisleri / Kemerburgaz Tesisleri",
    history:
      "1905 yılında Ali Sami Yen ve arkadaşları tarafından kurulan Galatasaray, UEFA Kupası ve UEFA Süper Kupa şampiyonluklarıyla Türk futbol tarihine adını altın harflerle yazdırmıştır.",
    academyNote:
      "Florya ve Kemerburgaz Futbol Akademisi yapılanmasıyla TFF Gelişim Ligleri ve U19 PAF Ligi'nde genç milli takımlara en çok oyuncu veren kulüplerin başında gelir.",
  },
  besiktas: {
    canonicalName: "Beşiktaş A.Ş.",
    founded: "1903",
    colors: "Siyah - Beyaz",
    district: "Beşiktaş, İstanbul",
    homeVenue: "BJK Fulya Hakkı Yeten Tesisleri",
    history:
      "1903 yılında kurulan Beşiktaş Jimnastik Kulübü, Türkiye'nin tescil edilen ilk spor kulübüdür. Köklü özkaynak düzeni geleneğiyle Türk futboluna onlarca yıldız oyuncu kazandırmıştır.",
    academyNote:
      "BJK Futbol Akademisi, Fulya Hakkı Yeten Tesisleri'nde yürüttüğü özkaynak düzeni programıyla U13'ten U19 PAF Ligi'ne kadar tüm TFF Gelişim kategorilerinde yarışmaktadır.",
  },
  trabzonspor: {
    canonicalName: "Trabzonspor A.Ş.",
    founded: "1967",
    colors: "Bordo - Mavi",
    district: "Ortahisar, Trabzon",
    homeVenue: "Mehmet Ali Yılmaz Tesisleri / Kadir Özcan Tesisleri",
    history:
      "1967 yılında kurulan Trabzonspor, Anadolu'dan çıkan ilk Süper Lig şampiyonu olarak Türk futbolunda devrim yaratmış; güçlü altyapı kültürüyle tanınan köklü bir kulüptür.",
    academyNote:
      "Özkan Sümer Futbol Akademisi çatısı altında U19 PAF Ligi ve tüm TFF Gelişim Liglerinde Türkiye şampiyonlukları ve Avrupa Gençlik Ligi başarılarıyla öne çıkar.",
  },
  kasimpasa: {
    canonicalName: "Kasımpaşa A.Ş.",
    founded: "1921",
    colors: "Lacivert - Beyaz",
    district: "Kemerburgaz / Eyüp, İstanbul",
    homeVenue:
      "Kemerburgaz Tesisleri (Mimar Sinan Mah. Bahçeköy Cad. Çatal Çiftlik Sok. No:26)",
    history:
      "1921 yılında kurulan Kasımpaşa Spor Kulübü, İstanbul'un en köklü semt kulüplerinden biri olarak Süper Lig'de istikrarlı biçimde mücadele etmektedir.",
    academyNote:
      "Kemerburgaz Tesisleri'ndeki modern futbol akademisiyle U19 PAF Ligi ve U13–U17 Gelişim Liglerinde üst sıralarda yer almaktadır.",
  },
  basaksehir: {
    canonicalName: "RAMS Başakşehir FK",
    founded: "1990 (FK: 2014)",
    colors: "Turuncu - Lacivert",
    district: "Başakşehir, İstanbul",
    homeVenue: "Başakşehir Fatih Terim Stadyumu / Altyapı Tesisleri",
    history:
      "2019-2020 Süper Lig şampiyonu olan Başakşehir FK, modern tesisleşmesi ve profesyonel organizasyon yapısıyla Türk futbolunda öne çıkan kulüpler arasındadır.",
    academyNote:
      "Başakşehir Futbol Akademisi, TFF Gelişim Ligleri ve U19 PAF Ligi'nde düzenli olarak genç milli takımlara sporcu yetiştirmektedir.",
  },
  bursaspor: {
    canonicalName: "Bursaspor",
    founded: "1963",
    colors: "Yeşil - Beyaz",
    district: "Nilüfer / Vakıfköy, Bursa",
    homeVenue: "Vakıfköy Orhan Özselek Tesisleri",
    history:
      "1963 yılında kurulan ve 2009-2010 Süper Lig şampiyonluğu yaşayan Bursaspor, Vakıfköy altyapı ekolüyle Türk futbolunun en üretken akademilerinden birine sahiptir.",
    academyNote:
      "Vakıfköy Orhan Özselek Tesisleri'nde yetişen sporcularla U13–U17 Gelişim Liglerinde Türkiye'nin en rekabetçi altyapı kadrolarını oluşturur.",
  },
  altinordu: {
    canonicalName: "Altınordu FK",
    founded: "1923",
    colors: "Kırmızı - Lacivert",
    district: "Torbalı / Selçuk, İzmir",
    homeVenue: "Metin Oktay Yerleşkesi",
    history:
      "1923 yılında İzmir'de kurulan Altınordu, 'İyi Birey, İyi Vatandaş, İyi Futbolcu' felsefesiyle Türkiye'nin önde gelen futbol akademi kulüplerinden biridir.",
    academyNote:
      "Torbalı Metin Oktay Yerleşkesi'nde yürüttüğü yatılı akademi modeliyle TFF Gelişim Liglerinde Avrupa'ya ve milli takımlara çok sayıda oyuncu kazandırmıştır.",
  },
};

export function getClubProfile(teamName: string): ClubProfileInfo {
  const rootKey = getClubRootKey(teamName);
  const matched = KNOWN_CLUB_PROFILES[rootKey];
  if (matched) return matched;

  const cleanName = teamName.replace(/\s+-\s*\(Çekildi\)$/i, "").trim();
  return {
    canonicalName: cleanName,
    district: "Türkiye",
    history: `${cleanName}, Türkiye Futbol Federasyonu (TFF) Gelişim Ligleri ve U19 PAF Ligi bünyesinde mücadele eden altyapı kulüplerinden biridir.`,
    academyNote: `${cleanName} altyapı kadroları, TFF resmi gelişim ligi statüsü kapsamında sporcuların teknik, taktik ve fiziksel gelişimini destekleyen düzenli resmi müsabakalarda yer almaktadır.`,
  };
}
