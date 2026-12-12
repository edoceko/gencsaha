import { ExternalLink, MapPin } from "lucide-react";
import { buildVenueMapsUrl } from "../lib/selectors";

interface VenueLocationBarProps {
  venueName: string;
}

export function VenueLocationBar({ venueName }: VenueLocationBarProps) {
  if (!venueName) return null;

  return (
    <a
      href={buildVenueMapsUrl(venueName)}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between gap-2 rounded-xl bg-[#011640]/80 border border-white/10 hover:border-sky-400/40 px-3 py-2 text-xs text-sky-100 transition-colors"
    >
      <span className="flex items-center gap-1.5 min-w-0">
        <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
        <span className="truncate font-medium">{venueName}</span>
      </span>
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300 shrink-0">
        Harita
        <ExternalLink className="w-3 h-3" aria-hidden="true" />
      </span>
    </a>
  );
}
