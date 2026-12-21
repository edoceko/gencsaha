import { MapPin } from "lucide-react";
import { resolveVenueInfo } from "../lib/venues";

interface VenueLocationBarProps {
  venueName: string | null | undefined;
  showFullAddress?: boolean;
  showMapLinks?: boolean;
  className?: string;
}

export function VenueLocationBar({
  venueName,
  showFullAddress = true,
  showMapLinks = true,
  className = "",
}: VenueLocationBarProps) {
  const venue = resolveVenueInfo(venueName);

  if (!venue) {
    return (
      <div
        className={`flex items-center gap-1.5 text-xs text-zinc-500 ${className}`}
      >
        <MapPin
          className="w-3.5 h-3.5 text-zinc-500 shrink-0"
          aria-hidden="true"
        />
        <span>Saha Belirlenecek</span>
      </div>
    );
  }

  return (
    <div
      className={`pt-2 mt-2 border-t border-white/10 space-y-1.5 ${className}`}
    >
      <div className="flex items-start gap-1.5 text-left">
        <MapPin
          className="w-3.5 h-3.5 text-white shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold text-white leading-snug">
            {venue.fullName}
          </p>
          {showFullAddress && (
            <p className="text-[11px] text-zinc-400 leading-snug mt-0.5">
              {venue.address}
            </p>
          )}
        </div>
      </div>

      {showMapLinks && (
        <div
          className="flex flex-wrap items-center gap-1.5 pl-5"
          role="group"
          aria-label={`${venue.fullName} yol tarifi uygulamaları`}
        >
        <a
          href={venue.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`${venue.fullName} konumunu Google Maps'te aç`}
          aria-label={`${venue.fullName} konumunu Google Maps'te aç`}
          className="inline-flex items-center gap-1 rounded-lg bg-[#141416] hover:bg-[#0D2B6B] border border-white/15 px-2 py-1 text-[11px] font-bold text-white transition-colors"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-3.5 h-3.5 shrink-0"
            aria-hidden="true"
          >
            <path
              fill="#EA4335"
              d="M12 2C8.13 2 5 5.13 5 9c0 1.74.5 3.37 1.41 4.84.95 1.54 2.2 2.86 3.16 4.4.47.75.81 1.45 1.17 2.26.26.55.47 1.5 1.26 1.5s1-.95 1.25-1.5c.37-.81.7-1.51 1.17-2.26.96-1.53 2.21-2.85 3.16-4.4C18.5 12.37 19 10.74 19 9c0-3.87-3.13-7-7-7z"
            />
            <circle cx="12" cy="9" r="2.8" fill="#FFFFFF" />
            <path
              fill="#4285F4"
              d="M12 2c3.87 0 7 3.13 7 7 0 1.74-.5 3.37-1.41 4.84L12 9V2z"
              opacity="0.85"
            />
            <path
              fill="#34A853"
              d="M6.41 13.84C5.5 12.37 5 10.74 5 9c0-2.15.97-4.07 2.5-5.36L12 9l-5.59 4.84z"
              opacity="0.85"
            />
          </svg>
          <span>Google Maps</span>
        </a>

        <a
          href={venue.appleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`${venue.fullName} konumunu Apple Harita'da (iPhone) aç`}
          aria-label={`${venue.fullName} konumunu Apple Harita'da (iPhone) aç`}
          className="inline-flex items-center gap-1 rounded-lg bg-[#141416] hover:bg-[#0D2B6B] border border-white/15 px-2 py-1 text-[11px] font-bold text-white transition-colors"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-3.5 h-3.5 shrink-0"
            aria-hidden="true"
          >
            <rect width="24" height="24" rx="5" fill="#007AFF" />
            <path
              d="M12 4.5l5.5 13.5-5.5-3.2-5.5 3.2L12 4.5z"
              fill="#FFFFFF"
            />
          </svg>
          <span>Apple Harita</span>
        </a>

        <a
          href={venue.yandexMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`${venue.fullName} konumunu Yandex Harita / Navi'de aç`}
          aria-label={`${venue.fullName} konumunu Yandex Harita / Navi'de aç`}
          className="inline-flex items-center gap-1 rounded-lg bg-[#141416] hover:bg-[#0D2B6B] border border-white/15 px-2 py-1 text-[11px] font-bold text-white transition-colors"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-3.5 h-3.5 shrink-0"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" fill="#FC3F1D" />
            <circle cx="12" cy="12" r="4" fill="#FFFFFF" />
          </svg>
          <span>Yandex</span>
        </a>
        </div>
      )}
    </div>
  );
}
