import { useMemo } from "react";
import {
  Calendar,
  ChevronRight,
  Flame,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { formatMatchDateTime } from "../lib/selectors";
import { useAppStore } from "../store/useAppStore";
import type { DatasetSnapshot, Match } from "../types/gencsaha";
import { FormGuideBadge } from "./FormGuideBadge";
import { TeamCrest } from "./TeamCrest";

interface HomeFeedViewProps {
  snapshot: DatasetSnapshot;
  onSelectMatch: (match: Match) => void;
}

export function HomeFeedView({ snapshot, onSelectMatch }: HomeFeedViewProps) {
  const openTeamDetail = useAppStore((s) => s.openTeamDetail);
  const setBottomTab = useAppStore((s) => s.setBottomTab);

  // Kasımpaşa summary across all youth categories (U19 -> U13)
  const kasimpasaSummary = useMemo(() => {
    return snapshot.groups
      .map((group) => {
        const rows = snapshot.standings_by_group[group.id] ?? [];
        const kp = rows.find((r) => r.is_kasimpasa);
        if (!kp) return null;
        return { group, row: kp };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.group.sort_order - b.group.sort_order);
  }, [snapshot]);

  const upcomingMatches = useMemo(() => {
    const nowTs = Date.now() - 2 * 60 * 60 * 1000;
    return snapshot.matches
      .filter(
        (m) =>
          m.is_kasimpasa_match &&
          m.status === "SCHEDULED" &&
          (!m.scheduled_at || Date.parse(m.scheduled_at) >= nowTs)
      )
      .sort((a, b) => {
        const ta = a.scheduled_at ? Date.parse(a.scheduled_at) : Number.MAX_SAFE_INTEGER;
        const tb = b.scheduled_at ? Date.parse(b.scheduled_at) : Number.MAX_SAFE_INTEGER;
        return ta - tb;
      })
      .slice(0, 6);
  }, [snapshot]);

  const recentResults = useMemo(() => {
    return snapshot.matches
      .filter(
        (m) =>
          m.is_kasimpasa_match &&
          m.status === "COMPLETED" &&
          m.home_goals !== null
      )
      .sort((a, b) => {
        const ta = a.scheduled_at ? Date.parse(a.scheduled_at) : b.week;
        const tb = b.scheduled_at ? Date.parse(b.scheduled_at) : a.week;
        return tb - ta;
      })
      .slice(0, 6);
  }, [snapshot]);

  const heroMatch = upcomingMatches[0] ?? recentResults[0] ?? null;

  return (
    <div className="space-y-5">
      {/* 1. Kasımpaşa SK Editorial Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#012169] via-[#0B3285] to-[#011640] border border-sky-400/30 p-4 shadow-xl space-y-3 relative overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TeamCrest name="Kasımpaşa A.Ş." isKasimpasa size="sm" />
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-sky-300 block">
                Kasımpaşa SK Altyapı Merkezi
              </span>
              <h1 className="font-brand text-sm font-black tracking-wide text-white">
                {snapshot.season} Gelişim Ligleri
              </h1>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-[10px] font-bold text-sky-200">
            <ShieldCheck className="w-3 h-3 text-sky-300" aria-hidden="true" />
            TFF Canlı
          </span>
        </div>

        {heroMatch && (
          <button
            type="button"
            onClick={() => onSelectMatch(heroMatch)}
            className="w-full text-left rounded-2xl bg-[#011640]/85 hover:bg-[#011640] border border-white/15 p-3.5 transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
              <span className="text-sky-300">
                {heroMatch.status === "SCHEDULED"
                  ? "Sıradaki Kasımpaşa Maçı"
                  : "Son Kasımpaşa Maçı"}{" "}
                • {heroMatch.category_code}
              </span>
              <span className="text-slate-300">{heroMatch.round_label}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="font-brand text-sm font-extrabold text-white leading-snug">
                {heroMatch.home_team_name}
                <span className="text-sky-400 mx-1.5">
                  {heroMatch.status === "COMPLETED" &&
                  heroMatch.home_goals !== null
                    ? `${heroMatch.home_goals} - ${heroMatch.away_goals}`
                    : "vs"}
                </span>
                {heroMatch.away_team_name}
              </p>
              <ChevronRight className="w-4 h-4 text-sky-300 shrink-0" />
            </div>

            <p className="text-[11px] text-slate-300">
              {formatMatchDateTime(heroMatch.scheduled_at)}
              {heroMatch.venue_name ? ` • ${heroMatch.venue_name}` : ""}
            </p>
          </button>
        )}
      </section>

      {/* 2. Kasımpaşa Tüm Yaş Grupları (U19–U13) Hızlı Durum */}
      <section aria-label="Kasımpaşa Yaş Grupları" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <h2 className="font-brand text-xs font-extrabold uppercase tracking-wider text-sky-100">
              Kasımpaşa Altyapı Takımları ({kasimpasaSummary.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setBottomTab("FAVORITES")}
            className="text-[11px] font-bold text-sky-300 hover:text-white"
          >
            Kartları Gör
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {kasimpasaSummary.map(({ group, row }) => (
            <button
              key={group.id}
              type="button"
              onClick={() => openTeamDetail(row.team_id, group.id)}
              className="rounded-2xl bg-[#062052] hover:bg-[#0B2B6B] border border-white/10 hover:border-sky-400/40 p-3 text-left transition-all space-y-2"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-brand text-sm font-black text-white">
                  {group.category_code}
                </span>
                <span className="rounded-full bg-white text-[#012169] px-2 py-0.5 text-[10px] font-extrabold tabular-nums">
                  {row.rank}. Sıra
                </span>
              </div>
              <p className="text-[11px] text-slate-300 tabular-nums">
                <strong className="text-white">{row.points} Puan</strong> •{" "}
                {row.played}O {row.won}G {row.drawn}B {row.lost}M
              </p>
              <FormGuideBadge entries={row.recent_form.slice(-5)} />
            </button>
          ))}
        </div>
      </section>

      {/* 3. Son Kasımpaşa Skorları (Tıklayınca Kadro & Goller) */}
      {recentResults.length > 0 && (
        <section aria-label="Son Skorlar" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <h2 className="font-brand text-xs font-extrabold uppercase tracking-wider text-sky-100">
                Son Kasımpaşa Sonuçları
              </h2>
            </div>
            <span className="text-[10px] font-semibold text-slate-400">
              Kadro & goller için dokun
            </span>
          </div>

          <div className="space-y-2">
            {recentResults.map((m) => {
              const kpHome = m.home_team_name.includes("Kasımpaşa");
              const myG = kpHome ? m.home_goals! : m.away_goals!;
              const oppG = kpHome ? m.away_goals! : m.home_goals!;
              const badgeCls =
                myG > oppG
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/35"
                  : myG === oppG
                    ? "bg-amber-400/20 text-amber-200 border-amber-300/35"
                    : "bg-rose-500/20 text-rose-300 border-rose-400/35";

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMatch(m)}
                  className="w-full rounded-2xl bg-[#062052] hover:bg-[#0B2B6B] border border-white/10 p-3 text-left transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                      {m.category_code} • {m.round_label}
                    </span>
                    <p className="text-xs font-bold text-white truncate">
                      {m.home_team_name} - {m.away_team_name}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {formatMatchDateTime(m.scheduled_at)}
                    </p>
                  </div>
                  <div
                    className={`rounded-xl border px-2.5 py-1.5 font-brand text-sm font-black tabular-nums shrink-0 ${badgeCls}`}
                  >
                    {m.home_goals} - {m.away_goals}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Yaklaşan Kasımpaşa Maçları */}
      {upcomingMatches.length > 0 && (
        <section aria-label="Yaklaşan Maçlar" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <h2 className="font-brand text-xs font-extrabold uppercase tracking-wider text-sky-100">
                Haftanın Kasımpaşa Programı
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setBottomTab("FIXTURE")}
              className="text-[11px] font-bold text-sky-300 hover:text-white"
            >
              Tüm Fikstür
            </button>
          </div>

          <div className="space-y-2">
            {upcomingMatches.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMatch(m)}
                className="w-full rounded-2xl bg-[#062052] hover:bg-[#0B2B6B] border border-white/10 p-3 text-left transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-0.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                    {m.category_code} • {m.round_label}
                  </span>
                  <p className="text-xs font-bold text-white truncate">
                    {m.home_team_name} - {m.away_team_name}
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    {formatMatchDateTime(m.scheduled_at)}
                    {m.venue_name ? ` • ${m.venue_name}` : ""}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-sky-300 shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
