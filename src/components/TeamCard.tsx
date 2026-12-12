import { Calendar, ChevronRight, Share2, Star, Trophy } from "lucide-react";
import {
  formatFriendlyGroupTitle,
  formatMatchDateTime,
  type TeamCardData,
} from "../lib/selectors";
import { buildMatchSharePayload } from "../lib/share";
import { useAppStore } from "../store/useAppStore";
import type { DetailSubTab, Match } from "../types/gencsaha";
import { FormGuideBadge } from "./FormGuideBadge";
import { TeamCrest } from "./TeamCrest";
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
  onSelectMatch?: (match: Match) => void;
}

export function TeamCard({
  data,
  isFavorite,
  onToggleFavorite,
  onOpenDetail,
  onSelectMatch,
}: TeamCardProps) {
  const openShare = useAppStore((s) => s.openShare);
  const { team, group, standing, lastMatch, nextMatch } = data;
  const friendlyGroup = formatFriendlyGroupTitle(
    group.category_name,
    group.group_name
  );

  const lastGoalsSnippet = lastMatch?.detail
    ? [
        ...lastMatch.detail.home.goals.map((g) => `${g.player} (${g.minute})`),
        ...lastMatch.detail.away.goals.map((g) => `${g.player} (${g.minute})`),
      ].slice(0, 3)
    : [];

  return (
    <article
      className={`rounded-2xl p-4 border shadow-lg space-y-3.5 transition-colors ${
        team.is_kasimpasa
          ? "bg-gradient-to-br from-[#062052] via-[#092968] to-[#041840] border-sky-400/30"
          : "bg-[#062052] border-white/10"
      }`}
    >
      {/* 1. Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => onOpenDetail(team.id, group.id)}
            className="font-brand text-base font-extrabold text-white hover:text-sky-300 truncate text-left transition-colors"
          >
            {team.name}
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(team.id, group.id)}
            aria-label={
              isFavorite
                ? `${team.name} favorilerden çıkar`
                : `${team.name} favorilere ekle`
            }
            aria-pressed={isFavorite}
            className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-white/10 shrink-0"
          >
            <Star
              className={`w-4 h-4 ${
                isFavorite
                  ? "fill-sky-400 text-sky-400"
                  : "text-slate-400"
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenDetail(team.id, group.id, { initialSubTab: "STANDINGS" })
          }
          className="bg-white hover:bg-sky-100 active:scale-95 text-[#012169] rounded-full px-2.5 py-1 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-all shadow-sm cursor-pointer"
        >
          <Trophy className="w-3 h-3" aria-hidden="true" />
          {standing
            ? `${standing.rank}. SIRA • ${standing.points} P`
            : "PUAN TABLOSU"}
        </button>
      </div>

      {/* 2. League subtitle */}
      <div className="flex items-center justify-between gap-2 -mt-2">
        <p className="text-xs font-semibold text-sky-300">
          {friendlyGroup}
        </p>
        {standing && (
          <span className="text-[11px] font-semibold text-slate-300 tabular-nums">
            {standing.played}O {standing.won}G {standing.drawn}B {standing.lost}M (AV{" "}
            {standing.goal_diff > 0 ? `+${standing.goal_diff}` : standing.goal_diff})
          </span>
        )}
      </div>

      {/* 3. Crest + Last 5 Form */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => onOpenDetail(team.id, group.id)}
          className="shrink-0"
          aria-label={`${team.name} detaylarını aç`}
        >
          <TeamCrest
            name={team.name}
            isKasimpasa={team.is_kasimpasa}
            size="md"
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

      {/* 4. Last Completed Match Score */}
      <div className="rounded-xl bg-[#011640]/80 border border-white/10 p-3 text-center">
        {lastMatch &&
        lastMatch.home_goals !== null &&
        lastMatch.away_goals !== null ? (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() =>
                onSelectMatch
                  ? onSelectMatch(lastMatch)
                  : onOpenDetail(team.id, group.id, {
                      initialSubTab: "MATCHES",
                      highlightMatchId: lastMatch.id,
                    })
              }
              className="w-full rounded-lg py-1 hover:bg-white/5 transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-semibold text-slate-300">
                {lastMatch.round_label} • {lastMatch.home_team_name} -{" "}
                {lastMatch.away_team_name}
              </p>
              <p className="font-brand text-3xl font-black my-1 text-white tabular-nums tracking-tight">
                {lastMatch.home_goals} - {lastMatch.away_goals}
              </p>
              {lastGoalsSnippet.length > 0 && (
                <p className="text-[11px] text-sky-200 truncate px-2">
                  ⚽ {lastGoalsSnippet.join(" • ")}
                </p>
              )}
            </button>
            <div className="flex justify-center pt-0.5">
              <button
                type="button"
                onClick={() => openShare(buildMatchSharePayload(lastMatch))}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-[11px] font-bold text-sky-200 transition-colors"
              >
                <Share2 className="w-3 h-3" aria-hidden="true" />
                Skoru Paylaş
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs font-semibold text-slate-400 py-2">
            Tamamlanmış maç skoru henüz yok
          </p>
        )}
      </div>

      {/* 5. Next Upcoming Match */}
      {nextMatch && (
        <div className="border-t border-white/10 pt-3 space-y-2">
          <button
            type="button"
            onClick={() =>
              onSelectMatch
                ? onSelectMatch(nextMatch)
                : onOpenDetail(team.id, group.id, {
                    initialSubTab: "MATCHES",
                    highlightMatchId: nextMatch.id,
                  })
            }
            className="w-full flex items-center justify-between gap-2 text-left hover:bg-white/5 rounded-xl p-1.5 -m-1.5 transition-colors"
          >
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-sky-400">
                <Calendar className="w-3 h-3" aria-hidden="true" />
                Sıradaki Maç • {nextMatch.round_label}
              </span>
              <p className="text-xs font-bold text-white truncate mt-0.5">
                {nextMatch.home_team_name} - {nextMatch.away_team_name}
              </p>
              <p className="text-[11px] text-slate-300">
                {formatMatchDateTime(nextMatch.scheduled_at)}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-sky-300 shrink-0" />
          </button>

          {nextMatch.venue_name && (
            <VenueLocationBar venueName={nextMatch.venue_name} />
          )}
        </div>
      )}
    </article>
  );
}
