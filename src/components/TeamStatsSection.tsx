import { BarChart3, Home, Plane, Trophy } from "lucide-react";
import type { TeamAnalyticsSummary } from "../lib/selectors";

interface TeamStatsSectionProps {
  analytics: TeamAnalyticsSummary;
  teamName: string;
}

export function TeamStatsSection({
  analytics,
  teamName,
}: TeamStatsSectionProps) {
  const { home, away, topScorers, cardLeaders } = analytics;
  const hasAny =
    home.played > 0 ||
    away.played > 0 ||
    topScorers.length > 0 ||
    cardLeaders.length > 0;

  if (!hasAny) return null;

  return (
    <div className="ksk-card rounded-2xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-white inline-flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4 text-sky-300" aria-hidden="true" />
          <span>{teamName} — İstatistikler</span>
        </h2>
      </div>

      {/* İç Saha vs Dış Saha Performansı */}
      {(home.played > 0 || away.played > 0) && (
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-black/40 border border-white/10 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-bold text-sky-300">
                <Home className="w-3 h-3" aria-hidden="true" />
                <span>İç Saha</span>
              </span>
              <span className="font-extrabold text-white tabular-nums">
                {home.points} P
              </span>
            </div>
            <p className="text-[11px] text-zinc-300 tabular-nums font-semibold">
              {home.played}O •{" "}
              <span className="text-emerald-400">{home.won}G</span>{" "}
              <span className="text-zinc-400">{home.drawn}B</span>{" "}
              <span className="text-rose-400">{home.lost}M</span>
            </p>
            <p className="text-[10.5px] text-zinc-400 tabular-nums">
              Gol: {home.goalsFor}:{home.goalsAgainst}
            </p>
          </div>

          <div className="rounded-xl bg-black/40 border border-white/10 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-bold text-zinc-300">
                <Plane className="w-3 h-3" aria-hidden="true" />
                <span>Dış Saha</span>
              </span>
              <span className="font-extrabold text-white tabular-nums">
                {away.points} P
              </span>
            </div>
            <p className="text-[11px] text-zinc-300 tabular-nums font-semibold">
              {away.played}O •{" "}
              <span className="text-emerald-400">{away.won}G</span>{" "}
              <span className="text-zinc-400">{away.drawn}B</span>{" "}
              <span className="text-rose-400">{away.lost}M</span>
            </p>
            <p className="text-[10.5px] text-zinc-400 tabular-nums">
              Gol: {away.goalsFor}:{away.goalsAgainst}
            </p>
          </div>
        </div>
      )}

      {/* Gol Krallığı */}
      {topScorers.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-zinc-300 inline-flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>Gol Krallığı</span>
          </h3>
          <ul className="rounded-xl bg-black/30 border border-white/10 divide-y divide-white/10">
            {topScorers.map((s, idx) => (
              <li
                key={s.player}
                className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-4 text-[11px] font-bold text-zinc-500 tabular-nums shrink-0">
                    {idx + 1}.
                  </span>
                  <span className="font-semibold text-white truncate">
                    {s.player}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#0D2B6B] border border-white/15 px-2 py-0.5 text-[11px] font-extrabold text-white tabular-nums shrink-0">
                  <span>{s.goals} Gol</span>
                  {s.penalties > 0 && (
                    <span className="text-sky-300 font-semibold">
                      ({s.penalties}P)
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Kart İstatistikleri */}
      {cardLeaders.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-zinc-300">
            Kart İstatistikleri
          </h3>
          <ul className="rounded-xl bg-black/30 border border-white/10 divide-y divide-white/10">
            {cardLeaders.map((c) => (
              <li
                key={c.player}
                className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-medium text-zinc-200 truncate min-w-0">
                  {c.player}
                </span>
                <div className="flex items-center gap-2 shrink-0 tabular-nums text-[11px] font-bold">
                  {c.yellow > 0 && (
                    <span className="inline-flex items-center gap-1 text-zinc-200">
                      <span
                        className="inline-block w-2 h-3 rounded-[1.5px] bg-[#FACC15]"
                        aria-hidden="true"
                      />
                      <span>{c.yellow}</span>
                    </span>
                  )}
                  {(c.red > 0 || c.secondYellow > 0) && (
                    <span className="inline-flex items-center gap-1 text-rose-300">
                      <span
                        className="inline-block w-2 h-3 rounded-[1.5px] bg-[#EF4444]"
                        aria-hidden="true"
                      />
                      <span>{c.red + c.secondYellow}</span>
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
