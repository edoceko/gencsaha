import {
  ExternalLink,
  Share2,
  Shield,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { formatMatchDateTime } from "../lib/selectors";
import { buildMatchSharePayload } from "../lib/share";
import { useAppStore } from "../store/useAppStore";
import type { Match } from "../types/gencsaha";
import { VenueLocationBar } from "./VenueLocationBar";

interface MatchDetailDrawerProps {
  match: Match | null;
  onClose: () => void;
}

export function MatchDetailDrawer({ match, onClose }: MatchDetailDrawerProps) {
  const openShare = useAppStore((s) => s.openShare);
  if (!match) return null;

  const detail = match.detail;
  const hasScore =
    match.status === "COMPLETED" &&
    match.home_goals !== null &&
    match.away_goals !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#010E2A]/85 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Maç Detayı"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#062052] border border-white/15 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="sticky top-0 z-10 bg-[#011640]/95 backdrop-blur-md border-b border-white/10 px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300 truncate">
              {match.category_name} • {match.round_label}
            </p>
            <p className="text-[11px] text-slate-300">
              {formatMatchDateTime(match.scheduled_at)}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openShare(buildMatchSharePayload(match))}
              aria-label="Maçı Paylaş"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sky-200"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Scoreboard */}
          <div className="rounded-2xl bg-gradient-to-br from-[#012169] via-[#072B75] to-[#011640] border border-sky-400/25 p-4 text-center space-y-2">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className="text-right">
                <p
                  className={`text-xs font-extrabold leading-snug ${
                    match.home_team_name.includes("Kasımpaşa")
                      ? "text-sky-300"
                      : "text-white"
                  }`}
                >
                  {match.home_team_name}
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-[#011640]/90 border border-white/15">
                <span className="font-brand text-2xl font-black tabular-nums tracking-tight">
                  {hasScore ? `${match.home_goals} - ${match.away_goals}` : "VS"}
                </span>
              </div>
              <div className="text-left">
                <p
                  className={`text-xs font-extrabold leading-snug ${
                    match.away_team_name.includes("Kasımpaşa")
                      ? "text-sky-300"
                      : "text-white"
                  }`}
                >
                  {match.away_team_name}
                </p>
              </div>
            </div>

            {detail &&
              (detail.home.goals.length > 0 || detail.away.goals.length > 0) && (
                <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-3 text-[11px]">
                  <div className="text-right space-y-0.5">
                    {detail.home.goals.map((g, idx) => (
                      <p key={idx} className="text-sky-100">
                        {g.player}{" "}
                        <span className="text-sky-300 font-bold">
                          {g.minute}
                        </span>{" "}
                        ⚽
                      </p>
                    ))}
                  </div>
                  <div className="text-left space-y-0.5">
                    {detail.away.goals.map((g, idx) => (
                      <p key={idx} className="text-sky-100">
                        ⚽{" "}
                        <span className="text-sky-300 font-bold">
                          {g.minute}
                        </span>{" "}
                        {g.player}
                      </p>
                    ))}
                  </div>
                </div>
              )}
          </div>

          {/* Venue & Map */}
          {match.venue_name && <VenueLocationBar venueName={match.venue_name} />}

          {/* Cards */}
          {detail &&
            (detail.home.cards.length > 0 || detail.away.cards.length > 0) && (
              <div className="rounded-2xl bg-[#011640]/70 border border-white/10 p-3 space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                  Kartlar
                </h3>
                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <div className="space-y-1">
                    {detail.home.cards.map((c, idx) => (
                      <p key={idx} className="text-slate-200">
                        {c.card_type === "Kırmızı" ? "🟥" : "🟨"} {c.player}{" "}
                        <span className="text-slate-400">{c.minute}</span>
                      </p>
                    ))}
                  </div>
                  <div className="space-y-1">
                    {detail.away.cards.map((c, idx) => (
                      <p key={idx} className="text-slate-200">
                        {c.card_type === "Kırmızı" ? "🟥" : "🟨"} {c.player}{" "}
                        <span className="text-slate-400">{c.minute}</span>
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            )}

          {/* Lineups (Starting XI & Subs) */}
          {detail &&
            (detail.home.lineup.length > 0 || detail.away.lineup.length > 0) && (
              <div className="space-y-3">
                {[
                  {
                    label: match.home_team_name,
                    side: detail.home,
                    isKp: match.home_team_name.includes("Kasımpaşa"),
                  },
                  {
                    label: match.away_team_name,
                    side: detail.away,
                    isKp: match.away_team_name.includes("Kasımpaşa"),
                  },
                ]
                  .sort((a, b) => (a.isKp === b.isKp ? 0 : a.isKp ? -1 : 1))
                  .map(({ label, side, isKp }) => (
                    <div
                      key={label}
                      className={`rounded-2xl border p-3 space-y-2 ${
                        isKp
                          ? "bg-[#012169]/80 border-sky-400/35"
                          : "bg-[#011640]/70 border-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Users
                            className="w-3.5 h-3.5 text-sky-400 shrink-0"
                            aria-hidden="true"
                          />
                          <h3 className="text-xs font-extrabold truncate">
                            {label} • İlk 11
                          </h3>
                        </div>
                        {side.coach && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-200 shrink-0">
                            <UserCheck className="w-3 h-3" aria-hidden="true" />
                            {side.coach}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        {side.lineup.map((p, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-1.5 rounded-lg bg-white/5 px-2 py-1"
                          >
                            <span className="w-5 text-center font-brand font-extrabold text-sky-300 tabular-nums shrink-0">
                              {p.no}
                            </span>
                            <span className="truncate text-slate-100">
                              {p.name}
                            </span>
                          </div>
                        ))}
                      </div>

                      {side.subs.length > 0 && (
                        <div className="pt-2 border-t border-white/10">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                            Yedekler ({side.subs.length})
                          </p>
                          <p className="text-[11px] text-slate-300 leading-relaxed">
                            {side.subs
                              .map((s) => `${s.no ? `#${s.no} ` : ""}${s.name}`)
                              .join(" • ")}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            )}

          {/* Referees */}
          {detail && detail.referees.length > 0 && (
            <div className="rounded-2xl bg-[#011640]/70 border border-white/10 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hakem Kadrosu</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {detail.referees.join(" • ")}
              </p>
            </div>
          )}

          {/* Direct TFF Link */}
          <a
            href={match.tff_url}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full rounded-xl bg-white hover:bg-sky-100 text-[#012169] font-brand font-extrabold text-xs tracking-wide py-3 px-4 inline-flex items-center justify-center gap-2 transition-colors min-h-[44px]"
          >
            <span>Resmi TFF Maç Sayfasını Aç (macId={match.tff_match_id})</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
