import { Calendar, ChevronRight, Clock, Star, Trophy } from "lucide-react";
import {
  formatFriendlyGroupTitle,
  formatMatchDateTime,
  getMatchStatusBadge,
  type TeamCardData,
} from "../lib/selectors";
import { buildMatchSharePayload, canShareMatch } from "../lib/share";
import { resolveTeamLogo } from "../lib/teamLogos";
import { useAppStore, type DetailSubTab } from "../store/useAppStore";
import { APP_ICON_LOGO } from "../types/gencsaha";
import { FormGuideBadge } from "./FormGuideBadge";
import { MatchEventsBlock } from "./MatchEventsBlock";
import { ShareTriggerButton } from "./ShareTriggerButton";
import { VenueLocationBar } from "./VenueLocationBar";

interface TeamCardProps {
  data: TeamCardData;
  isFavorite: boolean;
  onToggleFavorite: (teamId: string, groupId: string) => void;
  onOpenDetail: (
    teamId: string,
    groupId: string,
    options?: { initialSubTab?: DetailSubTab; highlightMatchId?: string }
  ) => void;
}

export function TeamCard({
  data,
  isFavorite,
  onToggleFavorite,
  onOpenDetail,
}: TeamCardProps) {
  const openShare = useAppStore((s) => s.openShare);
  const { team, group, standing, lastMatch, awaitingResultMatch, nextMatch } =
    data;
  const friendlyGroup = formatFriendlyGroupTitle(
    group.category_name,
    group.group_name
  );

  return (
    <article className="ksk-card rounded-2xl shadow-lg p-4 mb-4">
      {/* 1. Başlık Satırı */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => onOpenDetail(team.id, group.id)}
            className="text-lg font-bold text-white hover:text-sky-300 truncate text-left transition-colors"
          >
            {team.name}
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(team.id, group.id)}
            aria-label={
              isFavorite
                ? `${team.name} takımını favorilerden çıkar`
                : `${team.name} takımını favorilere ekle`
            }
            aria-pressed={isFavorite}
            className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-full hover:bg-white/10 shrink-0"
          >
            <Star
              className={`w-4 h-4 ${
                isFavorite ? "fill-white text-white" : "text-zinc-500"
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Sağ üst: Sıra ve Puan Rozeti (Kasımpaşa Lacivert / Kırmızı vurgu) */}
        <button
          type="button"
          onClick={() =>
            onOpenDetail(team.id, group.id, { initialSubTab: "STANDINGS" })
          }
          title="Puan tablosuna git"
          aria-label={
            standing
              ? `${standing.rank}. Sıra ${standing.points} Puan — Puan tablosuna git`
              : "Puan tablosuna git"
          }
          className="bg-[#0D2B6B] hover:bg-[#1B4DB8] active:scale-95 text-white border border-white/20 rounded-full px-2.5 py-1 text-xs font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-all cursor-pointer shadow-xs"
        >
          <Trophy className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
          {standing
            ? `${standing.rank}. SIRA - ${standing.points} PUAN`
            : "PUAN TABLOSU"}
        </button>
      </div>

      {/* 2. Alt Başlık */}
      <p className="text-xs text-zinc-400 mt-0.5">
        TFF • {friendlyGroup}
      </p>

      {/* 3. Orta Gövde: Arma + İnteraktif Son 5 Maç */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpenDetail(team.id, group.id)}
          aria-label={`${team.name} kulüp detaylarını aç`}
          className="shrink-0 rounded-full focus:outline-none"
        >
          <img
            src={resolveTeamLogo(team.name, team.logo_url)}
            onError={(e) => {
              if (
                e.currentTarget.src !==
                window.location.origin + APP_ICON_LOGO
              ) {
                e.currentTarget.src = APP_ICON_LOGO;
              }
            }}
            alt={`${team.name} kulüp arması`}
            className="w-12 h-12 rounded-xl object-contain bg-[#141416] p-1 border border-white/15"
          />
        </button>
        <FormGuideBadge
          entries={standing?.recent_form ?? []}
          onSelectMatch={(matchId) =>
            onOpenDetail(team.id, group.id, {
              initialSubTab: "MATCHES",
              highlightMatchId: matchId,
            })
          }
        />
      </div>

      {/* 4. Son Maç Skoru (Merkez) */}
      <div className="mt-4 text-center">
        {lastMatch &&
        lastMatch.home_goals !== null &&
        lastMatch.away_goals !== null ? (
          <div className="space-y-1.5">
            <div className="w-full rounded-xl py-2 px-2.5 bg-black/30 border border-white/5">
              <button
                type="button"
                onClick={() =>
                  onOpenDetail(team.id, group.id, {
                    initialSubTab: "MATCHES",
                    highlightMatchId: lastMatch.id,
                  })
                }
                className="w-full rounded-lg py-0.5 hover:bg-white/5 transition-colors focus:outline-none cursor-pointer"
                title="Bu maçın detayına git"
              >
                <p className="text-[12px] font-medium text-zinc-400">
                  {lastMatch.home_team_name} - {lastMatch.away_team_name}
                </p>
                <p className="text-4xl font-black my-1.5 text-white tabular-nums tracking-tight">
                  {lastMatch.home_goals} - {lastMatch.away_goals}
                </p>
                {lastMatch.round_label && (
                  <p className="text-[11px] font-semibold text-zinc-500">
                    {lastMatch.round_label}
                    {lastMatch.scheduled_at
                      ? ` • ${formatMatchDateTime(lastMatch.scheduled_at)}`
                      : ""}
                  </p>
                )}
              </button>
              <MatchEventsBlock events={lastMatch.events} compact />
            </div>
            <div className="flex justify-center pt-1">
              <ShareTriggerButton
                label="Skoru Paylaş"
                ariaLabel={`${lastMatch.home_team_name} - ${lastMatch.away_team_name} maç sonucunu paylaş`}
                onClick={() => openShare(buildMatchSharePayload(lastMatch))}
              />
            </div>
          </div>
        ) : (
          <p className="text-sm font-semibold text-zinc-500 py-3">
            Tamamlanmış maç skoru henüz yok
          </p>
        )}
      </div>

      {/* 4.5. Oynandı / TFF Skoru Beklenen Maç Bandı */}
      {awaitingResultMatch && (
        <div className="mt-3 rounded-xl bg-amber-500/10 border border-amber-400/30 p-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-extrabold text-amber-300 whitespace-nowrap">
              <Clock className="w-3 h-3" aria-hidden="true" />
              <span>Sonuç Bekleniyor</span>
            </span>
            <span className="text-zinc-400 tabular-nums">
              {formatMatchDateTime(awaitingResultMatch.scheduled_at)}
            </span>
          </div>
          <p className="text-xs font-bold text-white truncate">
            {awaitingResultMatch.home_team_name} -{" "}
            {awaitingResultMatch.away_team_name}
          </p>
        </div>
      )}

      {/* 5. Gelecek Maç Alanı */}
      <div className="border-t border-white/10 mt-3 pt-3">
        {nextMatch ? (
          <div className="min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-zinc-400 font-semibold truncate">
                Gelecek Maç:{" "}
                <span className="font-semibold text-white">
                  {nextMatch.home_team_name} - {nextMatch.away_team_name}
                </span>
              </p>
              <span
                className="animate-pulse bg-[#D61F26] w-2 h-2 rounded-full shrink-0"
                title="Yaklaşan maç"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-zinc-200 font-medium min-w-0">
                <Calendar
                  className="w-3.5 h-3.5 text-zinc-400 shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {formatMatchDateTime(nextMatch.scheduled_at)}
                </span>
              </div>
              {canShareMatch(nextMatch) && (
                <ShareTriggerButton
                  label="Paylaş"
                  variant="ghost"
                  ariaLabel={`${nextMatch.home_team_name} - ${nextMatch.away_team_name} maç programını paylaş`}
                  onClick={() => openShare(buildMatchSharePayload(nextMatch))}
                />
              )}
            </div>
            {nextMatch.venue_name && (
              <VenueLocationBar
                venueName={nextMatch.venue_name}
                showMapLinks={
                  getMatchStatusBadge(nextMatch).tone === "scheduled"
                }
              />
            )}
          </div>
        ) : (
          <p className="text-xs text-zinc-500">
            Planlanmış gelecek maç görünmüyor
          </p>
        )}
      </div>

      {/* 6. Kulüp Detayı, Puan Durumu ve Maçlar Aksiyonu */}
      <button
        type="button"
        onClick={() => onOpenDetail(team.id, group.id)}
        className="mt-3 w-full rounded-xl bg-black/40 hover:bg-[#0D2B6B]/60 border border-white/10 px-3 py-2 text-xs font-bold text-white flex items-center justify-between transition-colors min-h-[40px]"
      >
        <span>Kulüp Detayı, Puan Durumu &amp; Tüm Maçlar</span>
        <ChevronRight className="w-4 h-4 text-zinc-400" aria-hidden="true" />
      </button>
    </article>
  );
}
