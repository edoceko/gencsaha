import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Calendar,
  ChevronRight,
  History,
  Info,
  MapPin,
  Palette,
  Star,
  Trophy,
} from "lucide-react";
import { getClubProfile } from "../lib/clubProfiles";
import {
  computeSplitStandings,
  computeTeamAnalytics,
  formatFriendlyGroupTitle,
  formatMatchDateTime,
  formatShortMatchDate,
  getClubSquads,
  getMatchStatusBadge,
  getStandingsReconciliationNote,
} from "../lib/selectors";
import {
  buildMatchSharePayload,
  buildStandingsSharePayload,
  canShareMatch,
} from "../lib/share";
import { resolveTeamLogo } from "../lib/teamLogos";
import { useAppStore, type DetailSubTab } from "../store/useAppStore";
import { APP_ICON_LOGO, type DatasetSnapshot } from "../types/gencsaha";
import { FormGuideBadge } from "./FormGuideBadge";
import { MatchEventsBlock } from "./MatchEventsBlock";
import { ShareTriggerButton } from "./ShareTriggerButton";
import { TeamStatsSection } from "./TeamStatsSection";
import { VenueLocationBar } from "./VenueLocationBar";

interface TeamDetailViewProps {
  snapshot: DatasetSnapshot;
  teamId: string;
  initialGroupId?: string;
  initialSubTab?: DetailSubTab;
  highlightMatchId?: string;
  onBack: () => void;
}

export function TeamDetailView({
  snapshot,
  teamId,
  initialGroupId,
  initialSubTab,
  highlightMatchId,
  onBack,
}: TeamDetailViewProps) {
  const favoriteKeys = useAppStore((s) => s.favoriteKeys);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const openTeamDetail = useAppStore((s) => s.openTeamDetail);
  const updateTeamDetailState = useAppStore((s) => s.updateTeamDetailState);
  const openShare = useAppStore((s) => s.openShare);

  const squads = useMemo(
    () => getClubSquads(snapshot, teamId),
    [snapshot, teamId]
  );

  const [activeSquadKey, setActiveSquadKeyState] = useState<string>("");
  const [subTab, setSubTabState] = useState<DetailSubTab>(
    initialSubTab ?? (highlightMatchId ? "MATCHES" : "OVERVIEW")
  );
  const [focusedMatchId, setFocusedMatchId] = useState<string | null>(
    highlightMatchId ?? null
  );
  const [standingsSplit, setStandingsSplit] = useState<
    "OVERALL" | "HOME" | "AWAY"
  >("OVERALL");

  const setActiveSquadKey = (key: string) => {
    setActiveSquadKeyState(key);
    const matched = squads.find((s) => s.key === key);
    if (matched) {
      updateTeamDetailState({ groupId: matched.group.id });
    }
  };

  const setSubTab = (tab: DetailSubTab) => {
    setSubTabState(tab);
    setFocusedMatchId(null);
    updateTeamDetailState({ initialSubTab: tab });
  };

  const focusMatchInMatchesTab = (matchId: string) => {
    setFocusedMatchId(matchId);
    setSubTabState("MATCHES");
    updateTeamDetailState({
      initialSubTab: "MATCHES",
      highlightMatchId: matchId,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (squads.length === 0) return;
    const exact = initialGroupId
      ? squads.find((s) => s.team.id === teamId && s.group.id === initialGroupId) ??
        squads.find((s) => s.group.id === initialGroupId)
      : null;
    const byTeam = squads.find((s) => s.team.id === teamId);
    setActiveSquadKeyState((exact ?? byTeam ?? squads[0]).key);
    setSubTabState(initialSubTab ?? (highlightMatchId ? "MATCHES" : "OVERVIEW"));
    setFocusedMatchId(highlightMatchId ?? null);
  }, [squads, teamId, initialGroupId, initialSubTab, highlightMatchId]);

  const activeSquad =
    squads.find((s) => s.key === activeSquadKey) ?? squads[0] ?? null;

  const standingSnippet = useMemo(() => {
    if (!activeSquad) return [];
    const rows = activeSquad.groupStandings;
    const idx = rows.findIndex((r) => r.team_id === activeSquad.team.id);
    if (idx === -1 || rows.length <= 5) return rows;
    const start = Math.max(0, Math.min(idx - 2, rows.length - 5));
    return rows.slice(start, start + 5);
  }, [activeSquad]);

  const overviewMatches = useMemo(() => {
    if (!activeSquad) return [];
    const awaiting = activeSquad.awaitingResultMatches.slice(0, 1);
    const next = activeSquad.upcomingMatches.slice(0, 2);
    const recent = activeSquad.completedMatches.slice(0, 4);
    return [...awaiting, ...next, ...recent];
  }, [activeSquad]);

  const displayedStandings = useMemo(() => {
    if (!activeSquad) return [];
    if (standingsSplit === "OVERALL") return activeSquad.groupStandings;
    return computeSplitStandings(
      snapshot,
      activeSquad.group.id,
      activeSquad.groupStandings,
      standingsSplit
    );
  }, [activeSquad, snapshot, standingsSplit]);

  const teamAnalytics = useMemo(() => {
    if (!activeSquad) return null;
    return computeTeamAnalytics(
      activeSquad.completedMatches,
      activeSquad.team.id
    );
  }, [activeSquad]);

  if (!activeSquad) {
    return (
      <div className="ksk-card rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm text-zinc-400">Takım bilgisi bulunamadı.</p>
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg bg-white text-black px-4 py-2 text-xs font-bold"
        >
          Geri Dön
        </button>
      </div>
    );
  }

  const profile = getClubProfile(activeSquad.team.name);
  const favSet = new Set(favoriteKeys);
  const isCurrentFav = favSet.has(activeSquad.key);
  const groupTitle = formatFriendlyGroupTitle(
    activeSquad.group.category_name,
    activeSquad.group.group_name
  );
  const standing = activeSquad.standing;
  const reconciliationNote = getStandingsReconciliationNote(
    standing,
    activeSquad.completedMatches.length,
    activeSquad.awaitingResultMatches.length
  );

  return (
    <section
      aria-label={`${profile.canonicalName} kulüp detayları`}
      className="space-y-4"
    >
      {/* 1. Kasımpaşa SK Tarzı Kulüp Başlığı */}
      <div className="ksk-card-hero text-white rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-white min-h-[36px] px-2 -ml-2 rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Geri Dön</span>
          </button>

          <div className="flex items-center gap-2">
            {activeSquad.groupStandings.length > 0 && (
              <ShareTriggerButton
                variant="dark"
                label="Paylaş"
                ariaLabel={`${groupTitle} puan durumunu paylaş`}
                onClick={() =>
                  openShare(
                    buildStandingsSharePayload(
                      groupTitle,
                      activeSquad.groupStandings,
                      activeSquad.team.id
                    )
                  )
                }
              />
            )}
            <button
              type="button"
              onClick={() =>
                toggleFavorite(activeSquad.team.id, activeSquad.group.id)
              }
              aria-pressed={isCurrentFav}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border transition-colors min-h-[36px] ${
                isCurrentFav
                  ? "bg-white border-white text-black"
                  : "bg-white/10 border-white/20 text-white hover:bg-white/20"
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  isCurrentFav ? "fill-black text-black" : "text-zinc-300"
                }`}
                aria-hidden="true"
              />
              <span>{isCurrentFav ? "Favorilerde" : "Favoriye Ekle"}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <img
            src={resolveTeamLogo(activeSquad.team.name, activeSquad.team.logo_url)}
            onError={(e) => {
              if (e.currentTarget.src !== window.location.origin + APP_ICON_LOGO) {
                e.currentTarget.src = APP_ICON_LOGO;
              }
            }}
            alt={`${profile.canonicalName} arması`}
            className="w-14 h-14 rounded-2xl object-contain bg-[#141416] border border-white/15 p-1.5 shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold tracking-tight text-white leading-snug">
              {profile.canonicalName}
            </h1>
            <p className="text-xs font-semibold text-sky-300 mt-0.5">
              {groupTitle}
            </p>
          </div>
        </div>

        {/* 2. Kulübün Yaş Kategorileri */}
        {squads.length > 1 && (
          <div className="pt-2 border-t border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold mb-1.5">
              Kulübün Yaş Kategorileri ({squads.length} Takım)
            </p>
            <div
              role="tablist"
              aria-label="Kulüp yaş kategorileri"
              className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5"
            >
              {squads.map((sq) => {
                const isSelected = sq.key === activeSquad.key;
                return (
                  <button
                    key={sq.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveSquadKey(sq.key)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors sm:px-3 sm:py-1.5 sm:text-xs ${
                      isSelected
                        ? "bg-white text-black font-extrabold"
                        : "bg-white/10 text-zinc-300 hover:bg-white/20"
                    }`}
                  >
                    {sq.tabLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Alt Sekmeler */}
        <div
          role="tablist"
          aria-label="Takım bilgi sekmeleri"
          className="no-scrollbar flex flex-nowrap items-center gap-1 overflow-x-auto pt-1 sm:gap-1.5"
        >
          {(
            [
              { id: "OVERVIEW", label: "Genel Bakış" },
              { id: "MATCHES", label: "Maçlar" },
              { id: "STANDINGS", label: "Puan Durumu" },
              { id: "HISTORY", label: "Tarihçe" },
            ] as const
          ).map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(t.id)}
                className={`grow shrink-0 whitespace-nowrap text-center rounded-full px-1.5 py-1.5 text-[11px] font-bold leading-none transition-colors border sm:px-2.5 sm:py-1.5 sm:text-xs ${
                  active
                    ? "bg-white text-black border-white"
                    : "bg-transparent text-zinc-300 border-white/20 hover:bg-white/10"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SEKME 1: GENEL BAKIŞ */}
      {subTab === "OVERVIEW" && (
        <div className="space-y-4">
          <div className="ksk-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white">Sezon Özeti</h2>
                <p className="text-xs text-zinc-400">{groupTitle}</p>
              </div>
              {standing && (
                <button
                  type="button"
                  onClick={() => setSubTab("STANDINGS")}
                  className="bg-[#0D2B6B] hover:bg-[#1B4DB8] text-white border border-white/20 rounded-full px-3 py-1 text-xs font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Trophy className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                  <span>
                    {standing.rank}. SIRA • {standing.points} P
                  </span>
                </button>
              )}
            </div>

            {standing && (
              <div className="grid grid-cols-6 gap-1.5 text-center bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs">
                <div>
                  <span className="block text-[10px] text-zinc-400">Maç</span>
                  <span className="font-extrabold text-white tabular-nums">
                    {standing.played}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-400">G</span>
                  <span className="font-extrabold text-emerald-400 tabular-nums">
                    {standing.won}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-400">B</span>
                  <span className="font-extrabold text-zinc-300 tabular-nums">
                    {standing.drawn}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-400">M</span>
                  <span className="font-extrabold text-rose-400 tabular-nums">
                    {standing.lost}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-400">A:Y</span>
                  <span className="font-extrabold text-zinc-200 tabular-nums text-[11px]">
                    {standing.goals_for}:{standing.goals_against}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-zinc-400">AV</span>
                  <span className="font-extrabold text-white tabular-nums">
                    {standing.goal_diff > 0
                      ? `+${standing.goal_diff}`
                      : standing.goal_diff}
                  </span>
                </div>
              </div>
            )}

            <FormGuideBadge
              entries={standing?.recent_form ?? []}
              onSelectMatch={(matchId) => focusMatchInMatchesTab(matchId)}
            />

            {reconciliationNote && (
              <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-[11px] text-amber-200 leading-snug">
                <Info className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{reconciliationNote}</span>
              </div>
            )}
          </div>

          {/* Maçlar Özeti */}
          <div className="ksk-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-white">
                Maçlar ve Program
              </h2>
              <span className="text-[12px] text-zinc-400">
                {activeSquad.allMatches.length} maç
              </span>
            </div>

            {overviewMatches.length === 0 ? (
              <p className="text-xs text-zinc-400 py-2">
                Kayıtlı maç bulunamadı.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {overviewMatches.map((m) => {
                  const isCompleted =
                    (m.status === "COMPLETED" || m.status === "WALKOVER") &&
                    m.home_goals !== null &&
                    m.away_goals !== null;
                  const statusBadge = getMatchStatusBadge(m);
                  const homeWon =
                    isCompleted && (m.home_goals ?? 0) > (m.away_goals ?? 0);
                  const awayWon =
                    isCompleted && (m.away_goals ?? 0) > (m.home_goals ?? 0);

                  return (
                    <div key={m.id} className="py-1.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => focusMatchInMatchesTab(m.id)}
                        className="w-full text-left py-1.5 px-2 -mx-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400 mb-1.5">
                          <span>
                            {m.round_label ? `${m.round_label} • ` : ""}
                            {isCompleted
                              ? formatShortMatchDate(m.scheduled_at)
                              : formatMatchDateTime(m.scheduled_at)}
                          </span>
                          <span
                            className={`font-bold ${
                              statusBadge.tone === "completed"
                                ? "text-emerald-400"
                                : statusBadge.tone === "awaiting" ||
                                    statusBadge.tone === "postponed"
                                  ? "text-amber-300"
                                  : statusBadge.tone === "cancelled"
                                    ? "text-rose-400"
                                    : "text-sky-300"
                            }`}
                          >
                            {statusBadge.label}
                          </span>
                        </div>

                        <div className="w-full flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <img
                              src={resolveTeamLogo(m.home_team_name)}
                              onError={(e) => {
                                if (
                                  e.currentTarget.src !==
                                  window.location.origin + APP_ICON_LOGO
                                ) {
                                  e.currentTarget.src = APP_ICON_LOGO;
                                }
                              }}
                              alt=""
                              aria-hidden="true"
                              className="w-4 h-4 rounded-sm object-contain bg-[#141416] shrink-0"
                            />
                            <span
                              className={`text-xs truncate ${
                                homeWon
                                  ? "font-extrabold text-white"
                                  : "font-semibold text-zinc-300"
                              }`}
                            >
                              {m.home_team_name}
                            </span>
                          </span>
                          {isCompleted && (
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-extrabold tabular-nums ${
                                homeWon ? "text-white" : "text-zinc-500"
                              }`}
                            >
                              {m.home_goals}
                              <span
                                className="w-2.5 inline-flex justify-center text-[10px] text-sky-300"
                                aria-hidden="true"
                              >
                                {homeWon ? "◀" : ""}
                              </span>
                            </span>
                          )}
                        </div>

                        <div className="w-full flex items-center justify-between gap-2 pt-1.5">
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <img
                              src={resolveTeamLogo(m.away_team_name)}
                              onError={(e) => {
                                if (
                                  e.currentTarget.src !==
                                  window.location.origin + APP_ICON_LOGO
                                ) {
                                  e.currentTarget.src = APP_ICON_LOGO;
                                }
                              }}
                              alt=""
                              aria-hidden="true"
                              className="w-4 h-4 rounded-sm object-contain bg-[#141416] shrink-0"
                            />
                            <span
                              className={`text-xs truncate ${
                                awayWon
                                  ? "font-extrabold text-white"
                                  : "font-semibold text-zinc-300"
                              }`}
                            >
                              {m.away_team_name}
                            </span>
                          </span>
                          {isCompleted && (
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-extrabold tabular-nums ${
                                awayWon ? "text-white" : "text-zinc-500"
                              }`}
                            >
                              {m.away_goals}
                              <span
                                className="w-2.5 inline-flex justify-center text-[10px] text-sky-300"
                                aria-hidden="true"
                              >
                                {awayWon ? "◀" : ""}
                              </span>
                            </span>
                          )}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSubTab("MATCHES")}
              className="mt-3 w-full rounded-full border border-white/15 py-2 text-xs font-bold text-white hover:bg-white/10 inline-flex items-center justify-center gap-1 min-h-[38px]"
            >
              <span>Tam Maç Programı</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Puan Durumu Özeti */}
          {standingSnippet.length > 0 && (
            <div className="ksk-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-white">
                  Puan Durumu Özeti
                </h2>
                <button
                  type="button"
                  onClick={() => setSubTab("STANDINGS")}
                  className="text-xs font-bold text-sky-300 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>Tam Tablo</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="rounded-xl border border-white/10 overflow-hidden bg-black/25">
                <table className="w-full table-fixed border-collapse text-[11px] text-left">
                  <colgroup>
                    <col className="w-7" />
                    <col />
                    <col className="w-8" />
                    <col className="w-10" />
                    <col className="w-9" />
                  </colgroup>
                  <thead>
                    <tr className="bg-white/[0.04] text-zinc-400 border-b border-white/10">
                      <th className="py-2 text-center font-bold">#</th>
                      <th className="py-2 px-2 font-bold border-l border-white/10">
                        Takım
                      </th>
                      <th className="py-2 text-center font-bold border-l border-white/10">
                        O
                      </th>
                      <th className="py-2 text-center font-bold border-l border-white/10">
                        AV
                      </th>
                      <th className="py-2 text-center font-bold border-l border-white/15 bg-white/[0.04] text-white">
                        P
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {standingSnippet.map((row) => {
                      const isSelf = row.team_id === activeSquad.team.id;
                      return (
                        <tr
                          key={row.team_id}
                          className={
                            isSelf
                              ? "bg-[#0D2B6B]/70 font-bold"
                              : "hover:bg-white/[0.03]"
                          }
                        >
                          <td className="py-2 text-center tabular-nums text-zinc-400">
                            {row.rank}
                          </td>
                          <td className="py-2 px-2 text-white border-l border-white/10">
                            <button
                              type="button"
                              onClick={() =>
                                openTeamDetail(row.team_id, activeSquad.group.id)
                              }
                              className="w-full inline-flex items-center gap-1.5 text-left hover:text-sky-300 min-w-0"
                            >
                              <img
                                src={resolveTeamLogo(row.team_name)}
                                onError={(e) => {
                                  if (
                                    e.currentTarget.src !==
                                    window.location.origin + APP_ICON_LOGO
                                  ) {
                                    e.currentTarget.src = APP_ICON_LOGO;
                                  }
                                }}
                                alt=""
                                aria-hidden="true"
                                className="w-4 h-4 rounded-sm object-contain bg-[#141416] shrink-0"
                              />
                              <span className="truncate leading-tight">
                                {row.team_name}
                              </span>
                            </button>
                          </td>
                          <td className="py-2 text-center tabular-nums text-zinc-300 border-l border-white/10">
                            {row.played}
                          </td>
                          <td className="py-2 text-center tabular-nums text-zinc-400 border-l border-white/10">
                            {row.goal_diff > 0
                              ? `+${row.goal_diff}`
                              : row.goal_diff}
                          </td>
                          <td className="py-2 text-center font-extrabold tabular-nums text-white border-l border-white/15 bg-white/[0.04]">
                            {row.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Kasımpaşa Oyuncu & İç/Dış Saha İstatistikleri */}
          {teamAnalytics && (
            <TeamStatsSection
              analytics={teamAnalytics}
              teamName={activeSquad.team.name}
            />
          )}

          {/* Kısa Kulüp Tarihçesi Önizleme */}
          <div className="ksk-card rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white inline-flex items-center gap-1.5">
                <History className="w-4 h-4 text-sky-300" aria-hidden="true" />
                <span>Kulüp Hakkında</span>
              </h2>
              <button
                type="button"
                onClick={() => setSubTab("HISTORY")}
                className="text-xs font-bold text-sky-300 hover:underline inline-flex items-center gap-0.5"
              >
                <span>Tarihçe</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              {profile.history}
            </p>
          </div>
        </div>
      )}

      {/* SEKME 2: MAÇLAR */}
      {subTab === "MATCHES" && (
        <div className="ksk-card rounded-2xl p-3 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-sm font-bold text-white">
                {activeSquad.team.name} — Maç Programı ve Sonuçlar
              </h2>
              <p className="text-xs text-zinc-400">{groupTitle}</p>
            </div>
            <FormGuideBadge
              entries={standing?.recent_form ?? []}
              selectedMatchId={focusedMatchId}
              onSelectMatch={(matchId) => focusMatchInMatchesTab(matchId)}
            />
          </div>

          {(() => {
            const focusedMatch = focusedMatchId
              ? activeSquad.allMatches.find((m) => m.id === focusedMatchId)
              : null;
            if (!focusedMatch) return null;
            const isCompleted =
              (focusedMatch.status === "COMPLETED" ||
                focusedMatch.status === "WALKOVER") &&
              focusedMatch.home_goals !== null &&
              focusedMatch.away_goals !== null;
            const myGoals =
              focusedMatch.home_team_id === activeSquad.team.id
                ? (focusedMatch.home_goals ?? 0)
                : (focusedMatch.away_goals ?? 0);
            const oppGoals =
              focusedMatch.home_team_id === activeSquad.team.id
                ? (focusedMatch.away_goals ?? 0)
                : (focusedMatch.home_goals ?? 0);
            const isWin = isCompleted && myGoals > oppGoals;
            const isDraw = isCompleted && myGoals === oppGoals;

            return (
              <div className="rounded-2xl bg-[#0D2B6B]/45 border border-sky-400/40 px-3 py-3 -mx-1 sm:mx-0 space-y-2.5 overflow-hidden">
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="font-extrabold text-sky-200 truncate">
                    {focusedMatch.round_label
                      ? `${focusedMatch.round_label} • `
                      : ""}
                    {isCompleted
                      ? isWin
                        ? "Galibiyet • Seçilen Maç"
                        : isDraw
                          ? "Beraberlik • Seçilen Maç"
                          : "Mağlubiyet • Seçilen Maç"
                      : "Planlandı • Seçilen Maç"}
                  </span>
                  <span className="text-zinc-300 font-semibold shrink-0 tabular-nums">
                    {formatMatchDateTime(focusedMatch.scheduled_at)}
                  </span>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openTeamDetail(
                        focusedMatch.home_team_id,
                        focusedMatch.group_id
                      )
                    }
                    className="min-w-0 text-[11.5px] leading-tight font-bold text-white text-left inline-flex items-center gap-1.5 hover:text-sky-300"
                  >
                    <img
                      src={resolveTeamLogo(focusedMatch.home_team_name)}
                      onError={(e) => {
                        if (
                          e.currentTarget.src !==
                          window.location.origin + APP_ICON_LOGO
                        ) {
                          e.currentTarget.src = APP_ICON_LOGO;
                        }
                      }}
                      alt=""
                      aria-hidden="true"
                      className="w-6 h-6 rounded-lg object-contain bg-[#141416] p-0.5 border border-white/15 shrink-0"
                    />
                    <span className="min-w-0 break-words line-clamp-2">
                      {focusedMatch.home_team_name}
                    </span>
                  </button>

                  <span className="px-2.5 py-1 rounded-xl bg-white text-black text-lg font-black tabular-nums shrink-0">
                    {isCompleted
                      ? `${focusedMatch.home_goals} - ${focusedMatch.away_goals}`
                      : "VS"}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      openTeamDetail(
                        focusedMatch.away_team_id,
                        focusedMatch.group_id
                      )
                    }
                    className="min-w-0 text-[11.5px] leading-tight font-bold text-white text-right inline-flex items-center justify-end gap-1.5 hover:text-sky-300"
                  >
                    <span className="min-w-0 break-words line-clamp-2">
                      {focusedMatch.away_team_name}
                    </span>
                    <img
                      src={resolveTeamLogo(focusedMatch.away_team_name)}
                      onError={(e) => {
                        if (
                          e.currentTarget.src !==
                          window.location.origin + APP_ICON_LOGO
                        ) {
                          e.currentTarget.src = APP_ICON_LOGO;
                        }
                      }}
                      alt=""
                      aria-hidden="true"
                      className="w-6 h-6 rounded-lg object-contain bg-[#141416] p-0.5 border border-white/15 shrink-0"
                    />
                  </button>
                </div>

                {isCompleted && (
                  <MatchEventsBlock
                    events={focusedMatch.events}
                    defaultShowSquad={true}
                  />
                )}

                {focusedMatch.venue_name && (
                  <VenueLocationBar
                    venueName={focusedMatch.venue_name}
                    showMapLinks={
                      getMatchStatusBadge(focusedMatch).tone === "scheduled"
                    }
                  />
                )}

                {canShareMatch(focusedMatch) && (
                  <div className="flex justify-end pt-1">
                    <ShareTriggerButton
                      label="Maçı Paylaş"
                      ariaLabel={`${focusedMatch.home_team_name} - ${focusedMatch.away_team_name} maçını paylaş`}
                      onClick={() =>
                        openShare(buildMatchSharePayload(focusedMatch))
                      }
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {(() => {
            const remainingMatches = focusedMatchId
              ? activeSquad.allMatches.filter((m) => m.id !== focusedMatchId)
              : activeSquad.allMatches;
            if (activeSquad.allMatches.length === 0) {
              return (
                <p className="text-xs text-zinc-400 py-4 text-center">
                  Bu kategoride henüz maç kaydı yok.
                </p>
              );
            }
            if (remainingMatches.length === 0) return null;
            return (
              <ul className="space-y-2.5">
                {remainingMatches.map((m) => {
                  const isCompleted =
                    (m.status === "COMPLETED" || m.status === "WALKOVER") &&
                    m.home_goals !== null &&
                    m.away_goals !== null;
                  const statusBadge = getMatchStatusBadge(m);
                  return (
                    <li
                      key={m.id}
                      className={`rounded-xl p-3 border transition-colors ${
                        statusBadge.tone === "awaiting"
                          ? "bg-amber-500/[0.06] border-amber-400/25"
                          : "bg-black/35 border-white/10"
                      }`}
                    >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400 mb-2">
                      <span>
                        {m.round_label ? `${m.round_label} • ` : ""}
                        {formatMatchDateTime(m.scheduled_at)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {!isCompleted && statusBadge.tone !== "scheduled" && (
                          <span className="rounded-full bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-bold text-amber-300 whitespace-nowrap shrink-0">
                            {statusBadge.label}
                          </span>
                        )}
                        {canShareMatch(m) && (
                          <ShareTriggerButton
                            variant="ghost"
                            ariaLabel={`${m.home_team_name} - ${m.away_team_name} maçını paylaş`}
                            onClick={() => openShare(buildMatchSharePayload(m))}
                          />
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openTeamDetail(m.home_team_id, m.group_id)
                        }
                        className="min-w-0 text-xs leading-tight font-bold text-white text-left inline-flex items-center gap-1.5 hover:text-sky-300"
                      >
                        <img
                          src={resolveTeamLogo(m.home_team_name)}
                          onError={(e) => {
                            if (
                              e.currentTarget.src !==
                              window.location.origin + APP_ICON_LOGO
                            ) {
                              e.currentTarget.src = APP_ICON_LOGO;
                            }
                          }}
                          alt=""
                          aria-hidden="true"
                          className="w-5 h-5 rounded-md object-contain bg-[#141416] p-0.5 shrink-0"
                        />
                        <span className="min-w-0 break-words line-clamp-2">
                          {m.home_team_name}
                        </span>
                      </button>

                      {isCompleted ? (
                        <span className="px-2.5 py-1 rounded-lg bg-[#0D2B6B] border border-white/20 text-white text-xs font-black tabular-nums shrink-0">
                          {m.home_goals} - {m.away_goals}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-lg bg-white/10 text-zinc-300 text-[12px] font-bold shrink-0">
                          VS
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          openTeamDetail(m.away_team_id, m.group_id)
                        }
                        className="min-w-0 text-xs leading-tight font-bold text-white text-right inline-flex items-center justify-end gap-1.5 hover:text-sky-300"
                      >
                        <span className="min-w-0 break-words line-clamp-2">
                          {m.away_team_name}
                        </span>
                        <img
                          src={resolveTeamLogo(m.away_team_name)}
                          onError={(e) => {
                            if (
                              e.currentTarget.src !==
                              window.location.origin + APP_ICON_LOGO
                            ) {
                              e.currentTarget.src = APP_ICON_LOGO;
                            }
                          }}
                          alt=""
                          aria-hidden="true"
                          className="w-5 h-5 rounded-md object-contain bg-[#141416] p-0.5 shrink-0"
                        />
                      </button>
                    </div>

                    {isCompleted && (
                      <MatchEventsBlock events={m.events} compact />
                    )}

                    {m.venue_name && (
                      <VenueLocationBar
                        venueName={m.venue_name}
                        showMapLinks={statusBadge.tone === "scheduled"}
                      />
                    )}
                    </li>
                  );
                })}
              </ul>
            );
          })()}
        </div>
      )}

      {/* SEKME 3: PUAN DURUMU */}
      {subTab === "STANDINGS" && (
        <div className="ksk-card rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white leading-snug">
                {groupTitle} — Puan Cetveli
              </h2>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Takım adına dokunarak kulüp detayına gidebilirsiniz
              </p>
            </div>
            <ShareTriggerButton
              label="Paylaş"
              ariaLabel={`${groupTitle} puan tablosunu paylaş`}
              onClick={() =>
                openShare(
                  buildStandingsSharePayload(
                    groupTitle,
                    activeSquad.groupStandings,
                    activeSquad.team.id
                  )
                )
              }
            />
          </div>

          {/* Genel | İç Saha | Dış Saha Filtresi */}
          <div
            role="tablist"
            aria-label="Puan durumu görünümü"
            className="grid grid-cols-3 bg-black/50 p-1 rounded-xl border border-white/10 mb-3"
          >
            {(
              [
                { id: "OVERALL", label: "Genel" },
                { id: "HOME", label: "İç Saha" },
                { id: "AWAY", label: "Dış Saha" },
              ] as const
            ).map((sp) => {
              const active = standingsSplit === sp.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStandingsSplit(sp.id)}
                  className={`min-h-[34px] rounded-lg text-[11.5px] font-bold transition-colors ${
                    active
                      ? "bg-white text-black shadow-xs"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {sp.label}
                </button>
              );
            })}
          </div>

          {standingsSplit === "OVERALL" && reconciliationNote && (
            <div className="mb-3 flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-[11px] text-amber-200 leading-snug">
              <Info className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{reconciliationNote}</span>
            </div>
          )}

          <div className="rounded-xl border border-white/10 overflow-hidden bg-black/30">
            <table className="w-full table-fixed border-collapse text-[11px] text-left">
              <colgroup>
                <col className="w-[24px]" />
                <col />
                <col className="w-[26px]" />
                <col className="w-[24px]" />
                <col className="w-[24px]" />
                <col className="w-[24px]" />
                <col className="w-[34px]" />
                <col className="w-[30px]" />
              </colgroup>
              <thead>
                <tr className="bg-white/[0.05] text-zinc-400 border-b border-white/10 text-[10px] uppercase tracking-wider">
                  <th scope="col" className="py-2 text-center font-bold">
                    #
                  </th>
                  <th
                    scope="col"
                    className="py-2 px-1.5 font-bold border-l border-white/10"
                  >
                    Takım
                  </th>
                  <th
                    scope="col"
                    className="py-2 text-center font-bold border-l border-white/10"
                  >
                    O
                  </th>
                  <th
                    scope="col"
                    className="py-2 text-center font-bold border-l border-white/10 text-emerald-400/90"
                  >
                    G
                  </th>
                  <th
                    scope="col"
                    className="py-2 text-center font-bold border-l border-white/10"
                  >
                    B
                  </th>
                  <th
                    scope="col"
                    className="py-2 text-center font-bold border-l border-white/10 text-rose-400/90"
                  >
                    M
                  </th>
                  <th
                    scope="col"
                    className="py-2 text-center font-bold border-l border-white/10"
                  >
                    AV
                  </th>
                  <th
                    scope="col"
                    className="py-2 text-center font-extrabold border-l border-white/15 bg-white/[0.04] text-white"
                  >
                    P
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {displayedStandings.map((row) => {
                  const isSelected = row.team_id === activeSquad.team.id;
                  const isFav = favSet.has(
                    `${row.team_id}::${activeSquad.group.id}`
                  );
                  const totalRows = displayedStandings.length;
                  const isTopZone =
                    standingsSplit === "OVERALL" && row.rank <= 2;
                  const isBottomZone =
                    standingsSplit === "OVERALL" &&
                    totalRows >= 10 &&
                    row.rank > totalRows - 2;
                  const zoneBorder = isSelected
                    ? "border-l-2 border-white text-white font-extrabold"
                    : isTopZone
                      ? "border-l-2 border-emerald-400 text-emerald-300 font-bold"
                      : isBottomZone
                        ? "border-l-2 border-rose-500/80 text-rose-300"
                        : "text-zinc-400";
                  return (
                    <tr
                      key={row.team_id}
                      className={
                        isSelected
                          ? "bg-[#0D2B6B]/75 font-bold"
                          : "hover:bg-white/[0.03]"
                      }
                    >
                      <td
                        className={`py-2.5 text-center tabular-nums ${zoneBorder}`}
                      >
                        {row.rank}
                      </td>
                      <td className="py-2.5 px-1.5 text-white border-l border-white/10">
                        <div className="flex items-center gap-1 min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              toggleFavorite(row.team_id, activeSquad.group.id)
                            }
                            aria-pressed={isFav}
                            aria-label={
                              isFav
                                ? `${row.team_name} favorilerden çıkar`
                                : `${row.team_name} favorilere ekle`
                            }
                            className="p-0.5 shrink-0"
                          >
                            <Star
                              className={`w-3 h-3 ${
                                isFav
                                  ? "fill-white text-white"
                                  : "text-zinc-600"
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openTeamDetail(row.team_id, activeSquad.group.id)
                            }
                            className="inline-flex items-center gap-1 text-left hover:text-sky-300 min-w-0 flex-1"
                          >
                            <img
                              src={resolveTeamLogo(row.team_name)}
                              onError={(e) => {
                                if (
                                  e.currentTarget.src !==
                                  window.location.origin + APP_ICON_LOGO
                                ) {
                                  e.currentTarget.src = APP_ICON_LOGO;
                                }
                              }}
                              alt=""
                              aria-hidden="true"
                              className="w-4 h-4 rounded-sm object-contain bg-[#141416] shrink-0"
                            />
                            <span className="leading-tight line-clamp-2 break-words">
                              {row.team_name}
                            </span>
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 text-center tabular-nums text-zinc-200 border-l border-white/10">
                        {row.played}
                      </td>
                      <td className="py-2.5 text-center tabular-nums text-emerald-400 border-l border-white/10">
                        {row.won}
                      </td>
                      <td className="py-2.5 text-center tabular-nums text-zinc-300 border-l border-white/10">
                        {row.drawn}
                      </td>
                      <td className="py-2.5 text-center tabular-nums text-rose-400 border-l border-white/10">
                        {row.lost}
                      </td>
                      <td className="py-2.5 text-center tabular-nums text-zinc-300 border-l border-white/10 leading-tight">
                        <span className="block">
                          {row.goal_diff > 0
                            ? `+${row.goal_diff}`
                            : row.goal_diff}
                        </span>
                        <span className="block text-[9px] text-zinc-500">
                          {row.goals_for}:{row.goals_against}
                        </span>
                      </td>
                      <td className="py-2.5 text-center font-extrabold tabular-nums text-white border-l border-white/15 bg-white/[0.04]">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {standingsSplit === "OVERALL" && displayedStandings.length >= 4 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-zinc-400 px-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
                <span>Zirve / Play-Off Hattı</span>
              </span>
              {displayedStandings.length >= 10 && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500" aria-hidden="true" />
                  <span>Alt Sıra</span>
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* SEKME 4: TARİHÇE */}
      {subTab === "HISTORY" && (
        <div className="space-y-4">
          <div className="ksk-card rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-white">
              {profile.canonicalName} — Kulüp Künyesi &amp; Tarihçe
            </h2>

            <dl className="grid grid-cols-2 gap-2 text-xs">
              {profile.founded && (
                <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                  <dt className="text-zinc-400 inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" aria-hidden="true" />
                    <span>Kuruluş Yılı</span>
                  </dt>
                  <dd className="font-bold text-white mt-0.5">
                    {profile.founded}
                  </dd>
                </div>
              )}
              {profile.colors && (
                <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                  <dt className="text-zinc-400 inline-flex items-center gap-1">
                    <Palette className="w-3 h-3" aria-hidden="true" />
                    <span>Kulüp Renkleri</span>
                  </dt>
                  <dd className="font-bold text-white mt-0.5">
                    {profile.colors}
                  </dd>
                </div>
              )}
              {profile.district && (
                <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                  <dt className="text-zinc-400 inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    <span>Merkez / Bölge</span>
                  </dt>
                  <dd className="font-bold text-white mt-0.5">
                    {profile.district}
                  </dd>
                </div>
              )}
              {profile.homeVenue && (
                <div className="bg-black/40 border border-white/10 rounded-xl p-2.5">
                  <dt className="text-zinc-400 inline-flex items-center gap-1">
                    <Building2 className="w-3 h-3" aria-hidden="true" />
                    <span>Saha / Tesis</span>
                  </dt>
                  <dd className="font-bold text-white mt-0.5">
                    {profile.homeVenue}
                  </dd>
                </div>
              )}
            </dl>

            <div className="pt-2 border-t border-white/10 space-y-2">
              <h3 className="text-xs font-bold text-white">Tarihçe</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {profile.history}
              </p>
              <h3 className="text-xs font-bold text-white pt-1">
                Altyapı ve Gelişim Ligleri
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {profile.academyNote}
              </p>
            </div>
          </div>

          <div className="ksk-card rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">
              Kulübün Ligdeki Tüm Kategorileri ({squads.length})
            </h3>
            <ul className="divide-y divide-white/10 text-xs">
              {squads.map((sq) => (
                <li
                  key={sq.key}
                  className="py-2.5 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSquadKey(sq.key);
                      setSubTab("OVERVIEW");
                    }}
                    className="text-left hover:text-sky-300"
                  >
                    <span className="font-bold text-white block">
                      {sq.tabLabel}
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      {sq.standing
                        ? `${sq.standing.rank}. Sıra • ${sq.standing.points} Puan (${sq.standing.won}G ${sq.standing.drawn}B ${sq.standing.lost}M)`
                        : `${sq.allMatches.length} Maç`}
                    </span>
                  </button>
                  <ChevronRight
                    className="w-4 h-4 text-zinc-500 shrink-0"
                    aria-hidden="true"
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
