import { APP_ICON_LOGO } from "../types/gencsaha";

/**
 * Normalizes Turkish team names for local club logo matching.
 */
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

const CLUB_LOGO_RULES: Array<{ patterns: string[]; logoPath: string }> = [
  { patterns: ["kasimpasa"], logoPath: "/assets/clubs/kasimpasa.png" },
  { patterns: ["fenerbahce"], logoPath: "/assets/clubs/fenerbahce.png" },
  { patterns: ["galatasaray"], logoPath: "/assets/clubs/galatasaray.svg" },
  { patterns: ["besiktas"], logoPath: "/assets/clubs/besiktas.png" },
  { patterns: ["trabzonspor"], logoPath: "/assets/clubs/trabzonspor.png" },
  { patterns: ["bursaspor"], logoPath: "/assets/clubs/bursaspor.png" },
  { patterns: ["kocaelispor"], logoPath: "/assets/clubs/kocaelispor.png" },
  { patterns: ["sakaryaspor"], logoPath: "/assets/clubs/sakaryaspor.png" },
  { patterns: ["samsunspor"], logoPath: "/assets/clubs/samsunspor.png" },
  { patterns: ["goztepe"], logoPath: "/assets/clubs/goztepe.png" },
  { patterns: ["alanyaspor"], logoPath: "/assets/clubs/alanyaspor.png" },
  { patterns: ["konyaspor"], logoPath: "/assets/clubs/konyaspor.png" },
  { patterns: ["rizespor"], logoPath: "/assets/clubs/rizespor.png" },
  { patterns: ["gaziantep"], logoPath: "/assets/clubs/gaziantepfk.png" },
  { patterns: ["genclerbirligi"], logoPath: "/assets/clubs/genclerbirligi.png" },
  { patterns: ["erzurumspor"], logoPath: "/assets/clubs/erzurumspor.png" },
  { patterns: ["corum"], logoPath: "/assets/clubs/corumfk.png" },
  { patterns: ["amed"], logoPath: "/assets/clubs/amed.png" },
  { patterns: ["karagumruk"], logoPath: "/assets/clubs/karagumruk.png" },
  { patterns: ["pendikspor", "pendik"], logoPath: "/assets/clubs/pendikspor.png" },
  { patterns: ["erokspor", "esenler"], logoPath: "/assets/clubs/erokspor.png" },
  { patterns: ["eyupspor", "eyupsultan"], logoPath: "/assets/clubs/eyupspor.png" },
  { patterns: ["basaksehir"], logoPath: "/assets/clubs/basaksehir_fk.png" },
  { patterns: ["sariyer"], logoPath: "/assets/clubs/sariyer_sk.png" },
  { patterns: ["umraniyespor", "umraniye"], logoPath: "/assets/clubs/umraniyespor.png" },
  { patterns: ["istanbulspor"], logoPath: "/assets/clubs/istanbulspor.svg" },
  { patterns: ["altinordu"], logoPath: "/assets/clubs/altinordu.png" },
  { patterns: ["karsiyaka"], logoPath: "/assets/clubs/karsiyaka.png" },
  { patterns: ["beylerbeyi"], logoPath: "/assets/clubs/beylerbeyi.png" },
  { patterns: ["silivrispor", "silivri"], logoPath: "/assets/clubs/silivrispor.png" },
  { patterns: ["sultanbeyli"], logoPath: "/assets/clubs/sultanbeyli.png" },
  { patterns: ["sultangazi"], logoPath: "/assets/clubs/sultangazi.png" },
  { patterns: ["vefa"], logoPath: "/assets/clubs/vefa.png" },
  { patterns: ["catalca"], logoPath: "/assets/clubs/catalcaspor.png" },
  {
    patterns: ["ibb", "istanbul bbsk", "istanbul buyuksehir"],
    logoPath: "/assets/clubs/ibb.png",
  },
];

export function resolveTeamLogo(
  teamName: string,
  explicitLogoUrl?: string | null
): string {
  if (explicitLogoUrl && explicitLogoUrl.startsWith("/assets/")) {
    return explicitLogoUrl;
  }

  const normalized = normalizeClubKey(teamName);
  if (!normalized) return APP_ICON_LOGO;

  for (const rule of CLUB_LOGO_RULES) {
    if (rule.patterns.some((p) => normalized.includes(p))) {
      return rule.logoPath;
    }
  }

  return APP_ICON_LOGO;
}
