import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ExternalLink,
  Share2,
  Star,
  Trophy,
} from "lucide-react";
import {
  formatFriendlyGroupTitle,
  formatMatchDateTime,
  getClubSquads,
} from "../lib/selectors";
import { buildStandingsSharePayload } from "../lib/share";
import { useAppStore } from "../store/useAppStore";
import type {
  DatasetSnapshot,
  DetailSubTab,
  Match,
} from "../types/gencsaha";
import { FormGuideBadge } from "./FormGuideBadge";
import { TeamCrest } from "./TeamCrest";

interface TeamDetailViewProps {
  snapshot: DatasetSnapshot;
  teamId: string;
  initialGroupId?: string;
  initialSubTab?: DetailSubTab;
  highlightMatchId?: string;
  onBack: () => void;
  onSelectMatch: (match: Match) => void;
}

export function TeamDetailView({
  snapshot,
  teamId,
  initialGroupId,
  initialSubTab,
  highlightMatchId,
  onBack,
  onSelectMatch,
}: TeamDetailViewProps) {
  const favoriteKeys = useAppStore((s) => s.favoriteKeys);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const openTeamDetail = useAppStore((s) => s.openTeamDetail);
  const openShare = useAppStore((s) => s.openShare);

  const squads = useMemo(
    () => getClubSquads(snapshot, teamId),
    [snapshot, teamId]
  );

  const [activeSquadKey, setActiveSquadKey] = useState("");
  const [subTab, setSubTab] = useState<DetailSubTab>(
    initialSubTab ?? (highlightMatchId ? "MATCHES" : "OVERVIEW")
  );

  useEffect(() => {
    if (squads.length === 0) return;
    const exact = initialGroupId
      ? squads.find((s) => s.group.id === initialGroupId)
      : null;
    setActiveSquadKey((exact ?? squads[0]).key);
    setSubTab(initialSubTab ?? (highlightMatchId ? "MATCHES" : "OVERVIEW"));
  }, [squads, initialGroupId, initialSubTab, highlightMatchId]);

  const activeSquad =
    squads.find((s) => s.key === activeSquadKey) ?? squads[0] ?? null;

  if (!activeSquad) {
    return (
      <div className="rounded-2xl bg-[#062052] border border-white/10 p-6 text-center space-y-3">
        <p className="text-sm text-slate-300">Takım bilgisi bulunamadı.</p>
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl bg-white text-[#012169] px-4 py-2 text-xs font-extrabold"
        >
          Geri Dön
        </button>
      </div>
    );
  }

  const isFav = favoriteKeys.includes(activeSquad.key);
  const groupTitle = formatFriendlyGroupTitle(
    activeSquad.group.category_name,
    activeSquad.group.group_name
  );
  const standing = activeSquad.standing;
  const allMatches = [
    ...activeSquad.upcomingMatches,
    ...activeSquad.completedMatches,
  ];

  return (
    <section aria-label={`${activeSquad.team.name} detayları`} className="space-y-4">
      {/* 1. Kasımpaşa SK / Google Sports Club Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#012169] via-[#0B3285] to-[#011640] border border-sky-400/30 p-4 shadow-xl space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-200 hover:text-white min-h-[36px] px-2 -ml-2 rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Geri</span>
          </button>

          <div className="flex items-center gap-2">
            {activeSquad.groupStandings.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  openShare(
                    buildStandingsSharePayload(
                      groupTitle,
                      activeSquad.groupStandings,
                      activeSquad.team.id
                    )
                  )
                }
                className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1.5 text-[11px] font-bold text-white"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                Paylaş
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                toggleFavorite(activeSquad.team.id, activeSquad.group.id)
              }
              aria-pressed={isFav}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold border transition-colors ${
                isFav
                  ? "bg-white text-[#012169] border-white"
                  : "bg-white/10 border-white/20 text-white hover:bg-white/20"
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  isFav ? "fill-[#012169] text-[#012169]" : "text-sky-200"
                }`}
                aria-hidden="true"
              />
              <span>{isFav ? "Favorilerde" : "Favorile"}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <TeamCrest
            name={activeSquad.team.name}
            isKasimpasa={activeSquad.team.is_kasimpasa}
            size="lg"
          />
          <div className="min-w-0">
            <h1 className="font-brand text-lg font-black text-white truncate">
              {activeSquad.team.name}
            </h1>
            <p className="text-xs font-semibold text-sky-300">{groupTitle}</p>
            {standing && (
              <p className="text-[11px] text-slate-200 mt-0.5 tabular-nums">
                <strong>{standing.rank}. Sıra</strong> •{" "}
                <strong>{standing.points} Puan</strong> ({standing.played}O{" "}
                {standing.won}G {standing.drawn}B {standing.lost}M)
              </p>
            )}
          </div>
        </div>

        {/* Age-Group Switcher Pills */}
        {squads.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-1">
            {squads.map((sq) => {
              const active = sq.key === activeSquad.key;
              return (
                <button
                  key={sq.key}
                  type="button"
                  onClick={() => setActiveSquadKey(sq.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-white text-[#012169] shadow-sm"
                      : "bg-white/10 text-sky-100 hover:bg-white/20"
                  }`}
                >
                  {sq.group.category_code}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Sub-Tabs */}
      <div
        role="tablist"
        className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#062052] border border-white/10 p-1"
      >
        {(
          [
            { id: "OVERVIEW", label: "Genel Bakış" },
            { id: "MATCHES", label: "Maçlar" },
            { id: "STANDINGS", label: "Puan Durumu" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={subTab === tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`py-2 rounded-xl text-xs font-extrabold transition-colors ${
              subTab === tab.id
                ? "bg-white text-[#012169] shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3. OVERVIEW */}
      {subTab === "OVERVIEW" && (
        <div className="space-y-4">
          {standing && (
            <div className="rounded-2xl bg-[#062052] border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                  Son 5 Maç Formu
                </h2>
                <span className="text-[11px] text-slate-300 tabular-nums">
                  Averaj:{" "}
                  <strong className="text-white">
                    {standing.goals_for}:{standing.goals_against} (
                    {standing.goal_diff > 0
                      ? `+${standing.goal_diff}`
                      : standing.goal_diff}
                    )
                  </strong>
                </span>
              </div>
              <FormGuideBadge
                entries={standing.recent_form}
                onSelectMatch={(mid) => {
                  const found = allMatches.find((m) => m.id === mid);
                  if (found) onSelectMatch(found);
                }}
              />
            </div>
          )}

          {/* Quick recent & next matches */}
          <div className="space-y-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-sky-200 px-1">
              Öne Çıkan Maçlar
            </h2>
            {[
              ...activeSquad.upcomingMatches.slice(0, 2),
              ...activeSquad.completedMatches.slice(0, 4),
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMatch(m)}
                className="w-full rounded-2xl bg-[#062052] hover:bg-[#0B2B6B] border border-white/10 p-3 text-left flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-extrabold uppercase text-sky-300">
                    {m.round_label} • {formatMatchDateTime(m.scheduled_at)}
                  </span>
                  <p className="text-xs font-bold text-white truncate mt-0.5">
                    {m.home_team_name} - {m.away_team_name}
                  </p>
                </div>
                <span className="font-brand text-sm font-black text-white bg-[#011640] border border-white/15 rounded-xl px-2.5 py-1 tabular-nums shrink-0">
                  {m.status === "COMPLETED" && m.home_goals !== null
                    ? `${m.home_goals} - ${m.away_goals}`
                    : "VS"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 4. MATCHES */}
      {subTab === "MATCHES" && (
        <div className="space-y-2">
          {allMatches.map((m) => {
            const isHighlighted = m.id === highlightMatchId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMatch(m)}
                className={`w-full rounded-2xl border p-3 text-left transition-colors space-y-1 ${
                  isHighlighted
                    ? "bg-[#0B2B6B] border-sky-400 ring-1 ring-sky-400/50"
                    : "bg-[#062052] hover:bg-[#0B2B6B] border-white/10"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold text-sky-300">
                  <span>{m.round_label}</span>
                  <span className="text-slate-300">
                    {formatMatchDateTime(m.scheduled_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-white truncate">
                    {m.home_team_name} - {m.away_team_name}
                  </p>
                  <span className="font-brand text-sm font-black tabular-nums bg-[#011640] border border-white/15 rounded-lg px-2 py-0.5 shrink-0">
                    {m.status === "COMPLETED" && m.home_goals !== null
                      ? `${m.home_goals} - ${m.away_goals}`
                      : "VS"}
                  </span>
                </div>
                {m.venue_name && (
                  <p className="text-[11px] text-slate-400 truncate">
                    🏟️ {m.venue_name}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* 5. STANDINGS */}
      {subTab === "STANDINGS" && (
        <div className="rounded-2xl bg-[#062052] border border-white/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                {groupTitle}
              </h2>
            </div>
            <a
              href={activeSquad.group.tff_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300 hover:text-white"
            >
              TFF
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] font-extrabold text-sky-300 bg-[#011640]/70">
                  <th className="py-2 pl-3 pr-1 text-left">#</th>
                  <th className="py-2 px-1 text-left">Takım</th>
                  <th className="py-2 px-1 text-center">O</th>
                  <th className="py-2 px-1 text-center">G</th>
                  <th className="py-2 px-1 text-center">B</th>
                  <th className="py-2 px-1 text-center">M</th>
                  <th className="py-2 px-1 text-center">AV</th>
                  <th className="py-2 pl-1 pr-3 text-right">P</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {activeSquad.groupStandings.map((row) => {
                  const isFocus =
                    row.team_id === activeSquad.team.id || row.is_kasimpasa;
                  return (
                    <tr
                      key={row.team_id}
                      onClick={() => openTeamDetail(row.team_id, activeSquad.group.id)}
                      className={`cursor-pointer transition-colors ${
                        isFocus
                          ? "bg-[#1D63DC]/35 font-extrabold text-white"
                          : "hover:bg-white/5 text-slate-200"
                      }`}
                    >
                      <td className="py-2.5 pl-3 pr-1 tabular-nums text-sky-300 font-bold">
                        {row.rank}
                      </td>
                      <td className="py-2.5 px-1 max-w-[155px] truncate">
                        {row.team_name}
                      </td>
                      <td className="py-2.5 px-1 text-center tabular-nums">
                        {row.played}
                      </td>
                      <td className="py-2.5 px-1 text-center tabular-nums">
                        {row.won}
                      </td>
                      <td className="py-2.5 px-1 text-center tabular-nums">
                        {row.drawn}
                      </td>
                      <td className="py-2.5 px-1 text-center tabular-nums">
                        {row.lost}
                      </td>
                      <td className="py-2.5 px-1 text-center tabular-nums">
                        {row.goal_diff > 0 ? `+${row.goal_diff}` : row.goal_diff}
                      </td>
                      <td className="py-2.5 pl-1 pr-3 text-right font-brand font-black text-white tabular-nums">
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
    </section>
  );
}
