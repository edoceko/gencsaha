/**
 * Centralized application sharing & organic promotion settings for Genç Saha (Kasımpaşa SK).
 */

const DEFAULT_APP_URL = "https://gencsaha.web.app";

export const APP_SHARE_META = {
  appName: "Genç Saha",
  tagline: "Kasımpaşa SK Altyapı Canlı Takip • TFF Gelişim Ligleri",
  developerCredit: "EdoDzeko",
  webBadgeLabel: "Genç Saha • Kasımpaşa SK Altyapı",
} as const;

export function getShareAppUrl(): string {
  const envUrl =
    typeof import.meta !== "undefined" &&
    typeof import.meta.env?.VITE_APP_URL === "string"
      ? import.meta.env.VITE_APP_URL.trim()
      : "";

  if (envUrl) return envUrl;

  if (typeof window !== "undefined") {
    const { protocol, hostname, origin } = window.location;
    if (
      protocol === "https:" &&
      hostname !== "localhost" &&
      hostname !== "127.0.0.1"
    ) {
      return origin;
    }
  }

  return DEFAULT_APP_URL;
}

export function getShareCtaLines(): string[] {
  const url = getShareAppUrl();
  if (url) {
    return [
      "⚽ Kasımpaşa SK U13–U19 canlı puan durumu, fikstür ve tüm TFF sonuçları Genç Saha'da:",
      `📲 ${url}`,
    ];
  }
  return [
    "⚽ Kasımpaşa SK U13–U19 canlı puan durumu ve fikstür Genç Saha'da!",
    "🌐 Genç Saha • Kasımpaşa SK Altyapı Takip",
  ];
}
