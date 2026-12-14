import { useState } from "react";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Shield,
  Users,
} from "lucide-react";
import type {
  MatchCardEvent,
  MatchEvents,
  MatchGoalEvent,
} from "../types/gencsaha";

interface MatchEventsBlockProps {
  events?: MatchEvents | null;
  compact?: boolean;
  defaultShowSquad?: boolean;
  className?: string;
}

function CardIcon({ type }: { type: MatchCardEvent["card_type"] }) {
  const lower = type.toLocaleLowerCase("tr");
  if (lower.includes("çift") || lower.includes("cift")) {
    return (
      <span
        className="relative inline-flex w-3.5 h-3.5 shrink-0 items-center justify-center"
        title="Çift Sarıdan Kırmızı Kart"
        aria-label="Çift Sarıdan Kırmızı Kart"
      >
        <span className="absolute left-0 top-0.5 w-2 h-2.5 rounded-[1.5px] bg-[#FACC15] ring-1 ring-black/40" />
        <span className="absolute right-0 bottom-0.5 w-2 h-2.5 rounded-[1.5px] bg-[#EF4444] ring-1 ring-black/40" />
      </span>
    );
  }
  if (lower.includes("kırmızı") || lower.includes("kirmizi")) {
    return (
      <span
        className="inline-block w-2.5 h-3.5 rounded-[2px] bg-[#EF4444] ring-1 ring-red-300/40 shadow-2xs shrink-0"
        title="Kırmızı Kart"
        aria-label="Kırmızı Kart"
      />
    );
  }
  return (
    <span
      className="inline-block w-2.5 h-3.5 rounded-[2px] bg-[#FACC15] ring-1 ring-yellow-200/40 shadow-2xs shrink-0"
      title="Sarı Kart"
      aria-label="Sarı Kart"
    />
  );
}

function GoalBallIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="w-3 h-3 shrink-0 text-white"
      aria-label="Gol"
    >
      <circle
        cx="8"
        cy="8"
        r="6.5"
        fill="#FFFFFF"
        stroke="#18181B"
        strokeWidth="1.2"
      />
      <polygon points="8,4.6 10.6,6.5 9.6,9.5 6.4,9.5 5.4,6.5" fill="#18181B" />
    </svg>
  );
}

function formatGoalSuffix(g: MatchGoalEvent): string {
  const parts: string[] = [];
  if (g.minute) parts.push(g.minute);
  if (g.goal_type === "P") parts.push("(P)");
  else if (g.goal_type === "K") parts.push("(KK)");
  return parts.join(" ");
}

export function MatchEventsBlock({
  events,
  compact = false,
  defaultShowSquad = false,
  className = "",
}: MatchEventsBlockProps) {
  const [showSquad, setShowSquad] = useState(defaultShowSquad);

  if (!events) return null;

  const homeGoals = events.home.goals ?? [];
  const awayGoals = events.away.goals ?? [];
  const homeCards = events.home.cards ?? [];
  const awayCards = events.away.cards ?? [];
  const homeLineup = events.home.lineup ?? [];
  const awayLineup = events.away.lineup ?? [];
  const homeSubs = events.home.subs ?? [];
  const awaySubs = events.away.subs ?? [];
  const homeSubEvents = events.home.substitutions ?? [];
  const awaySubEvents = events.away.substitutions ?? [];
  const homeCoach = events.home.coach ?? "";
  const awayCoach = events.away.coach ?? "";
  const referees = events.referees ?? [];

  const hasGoals = homeGoals.length > 0 || awayGoals.length > 0;
  const hasCards = homeCards.length > 0 || awayCards.length > 0;
  const hasSubEvents = homeSubEvents.length > 0 || awaySubEvents.length > 0;
  const hasSquad =
    homeLineup.length > 0 ||
    awayLineup.length > 0 ||
    homeSubs.length > 0 ||
    awaySubs.length > 0 ||
    hasSubEvents ||
    Boolean(homeCoach) ||
    Boolean(awayCoach);
  const hasReferees = referees.length > 0;

  if (!hasGoals && !hasCards && !hasSquad && !hasReferees) return null;

  const textSize = compact ? "text-[10.5px]" : "text-[11px]";

  return (
    <div
      className={`mt-2.5 pt-2.5 border-t border-white/10 space-y-2 text-left ${className}`}
    >
      {/* 1. Goller */}
      {hasGoals && (
        <div className="grid grid-cols-2 gap-2 items-start">
          <ul className="space-y-1 pr-1.5 border-r border-white/10 min-h-[14px]">
            {homeGoals.map((g, idx) => (
              <li
                key={`hg-${idx}-${g.player}-${g.minute}`}
                className={`flex items-start gap-1.5 ${textSize} leading-tight text-zinc-200`}
              >
                <span className="mt-0.5">
                  <GoalBallIcon />
                </span>
                <span className="min-w-0 break-words">
                  <span className="font-semibold text-white">{g.player}</span>{" "}
                  <span className="text-zinc-400 tabular-nums font-medium whitespace-nowrap">
                    {formatGoalSuffix(g)}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <ul className="space-y-1 pl-1 min-h-[14px]">
            {awayGoals.map((g, idx) => (
              <li
                key={`ag-${idx}-${g.player}-${g.minute}`}
                className={`flex items-start justify-end gap-1.5 ${textSize} leading-tight text-zinc-200 text-right`}
              >
                <span className="min-w-0 break-words">
                  <span className="font-semibold text-white">{g.player}</span>{" "}
                  <span className="text-zinc-400 tabular-nums font-medium whitespace-nowrap">
                    {formatGoalSuffix(g)}
                  </span>
                </span>
                <span className="mt-0.5">
                  <GoalBallIcon />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 2. Sarı & Kırmızı Kartlar */}
      {hasCards && (
        <div
          className={`grid grid-cols-2 gap-2 items-start ${
            hasGoals ? "pt-2 border-t border-white/5" : ""
          }`}
        >
          <ul className="space-y-1.5 pr-1.5 border-r border-white/10 min-h-[14px]">
            {homeCards.map((c, idx) => (
              <li
                key={`hc-${idx}-${c.player}-${c.minute}`}
                className={`flex items-start gap-1.5 ${textSize} leading-tight text-zinc-300`}
              >
                <span className="mt-0.5">
                  <CardIcon type={c.card_type} />
                </span>
                <span className="min-w-0 break-words">
                  <span className="font-medium text-zinc-200">{c.player}</span>
                  {c.minute && (
                    <span className="text-zinc-400 tabular-nums ml-1 whitespace-nowrap">
                      {c.minute}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>

          <ul className="space-y-1.5 pl-1 min-h-[14px]">
            {awayCards.map((c, idx) => (
              <li
                key={`ac-${idx}-${c.player}-${c.minute}`}
                className={`flex items-start justify-end gap-1.5 ${textSize} leading-tight text-zinc-300 text-right`}
              >
                <span className="min-w-0 break-words">
                  {c.minute && (
                    <span className="text-zinc-400 tabular-nums mr-1 whitespace-nowrap">
                      {c.minute}
                    </span>
                  )}
                  <span className="font-medium text-zinc-200">{c.player}</span>
                </span>
                <span className="mt-0.5">
                  <CardIcon type={c.card_type} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 3. Hakemler */}
      {hasReferees && (
        <div
          className={`flex items-start gap-1.5 ${textSize} text-zinc-400 ${
            hasGoals || hasCards ? "pt-2 border-t border-white/5" : ""
          }`}
        >
          <Shield
            className="w-3 h-3 text-sky-300 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="leading-snug min-w-0">
            <span className="font-bold text-zinc-300">Hakemler: </span>
            <span>{referees.join(" • ")}</span>
          </p>
        </div>
      )}

      {/* 4. Oyuncu Değişiklikleri, İlk 11, Yedekler & Teknik Sorumlu */}
      {hasSquad && (
        <div className="pt-1.5 border-t border-white/5">
          <button
            type="button"
            onClick={() => setShowSquad((prev) => !prev)}
            aria-expanded={showSquad}
            className="w-full flex items-center justify-between gap-2 rounded-lg bg-black/40 hover:bg-[#0D2B6B]/50 border border-white/10 px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
              <span>
                {showSquad
                  ? "Kadro & Değişiklikleri Gizle"
                  : hasSubEvents
                    ? "İlk 11, Yedekler & Değişiklikler"
                    : "İlk 11 & Yedekler"}
              </span>
            </span>
            {showSquad ? (
              <ChevronUp className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
            )}
          </button>

          {showSquad && (
            <div className="mt-2 rounded-xl bg-black/35 border border-white/10 p-2.5 space-y-2.5">
              {/* Oyuncu Değişiklikleri */}
              {hasSubEvents && (
                <div className="pb-2 border-b border-white/10">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 text-center mb-1.5 inline-flex items-center justify-center gap-1 w-full">
                    <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                    <span>Oyuncu Değişiklikleri</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 items-start">
                    <ul className="space-y-1.5 pr-1.5 border-r border-white/10">
                      {homeSubEvents.map((s, idx) => (
                        <li
                          key={`hsub-${idx}-${s.minute}-${s.in_player}`}
                          className="text-[10px] leading-tight space-y-0.5"
                        >
                          <div className="flex items-center gap-1 text-emerald-300 font-semibold">
                            <ArrowUp className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{s.in_player || "-"}</span>
                            {s.minute && (
                              <span className="text-zinc-400 tabular-nums shrink-0">
                                {s.minute}
                              </span>
                            )}
                          </div>
                          {s.out_player && (
                            <div className="flex items-center gap-1 text-rose-300/80">
                              <ArrowDown className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{s.out_player}</span>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>

                    <ul className="space-y-1.5 pl-1">
                      {awaySubEvents.map((s, idx) => (
                        <li
                          key={`asub-${idx}-${s.minute}-${s.in_player}`}
                          className="text-[10px] leading-tight space-y-0.5 text-right"
                        >
                          <div className="flex items-center justify-end gap-1 text-emerald-300 font-semibold">
                            {s.minute && (
                              <span className="text-zinc-400 tabular-nums shrink-0">
                                {s.minute}
                              </span>
                            )}
                            <span className="truncate">{s.in_player || "-"}</span>
                            <ArrowUp className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                          </div>
                          {s.out_player && (
                            <div className="flex items-center justify-end gap-1 text-rose-300/80">
                              <span className="truncate">{s.out_player}</span>
                              <ArrowDown className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* İlk 11 */}
              {(homeLineup.length > 0 || awayLineup.length > 0) && (
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300 text-center mb-1.5">
                    İlk 11
                  </p>
                  <div className="grid grid-cols-2 gap-2 items-start">
                    <ul className="space-y-1 pr-1.5 border-r border-white/10">
                      {homeLineup.map((p, idx) => (
                        <li
                          key={`hl-${idx}-${p.no}-${p.name}`}
                          className="flex items-baseline gap-1.5 text-[10.5px] leading-tight text-zinc-200"
                        >
                          <span className="w-4 text-right text-zinc-500 font-bold tabular-nums shrink-0">
                            {p.no}
                          </span>
                          <span className="truncate font-medium">{p.name}</span>
                        </li>
                      ))}
                    </ul>
                    <ul className="space-y-1 pl-1">
                      {awayLineup.map((p, idx) => (
                        <li
                          key={`al-${idx}-${p.no}-${p.name}`}
                          className="flex items-baseline justify-end gap-1.5 text-[10.5px] leading-tight text-zinc-200 text-right"
                        >
                          <span className="truncate font-medium">{p.name}</span>
                          <span className="w-4 text-left text-zinc-500 font-bold tabular-nums shrink-0">
                            {p.no}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Yedekler */}
              {(homeSubs.length > 0 || awaySubs.length > 0) && (
                <div className="pt-2 border-t border-white/10">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 text-center mb-1.5">
                    Yedekler
                  </p>
                  <div className="grid grid-cols-2 gap-2 items-start">
                    <ul className="space-y-1 pr-1.5 border-r border-white/10">
                      {homeSubs.map((p, idx) => (
                        <li
                          key={`hs-${idx}-${p.no}-${p.name}`}
                          className="flex items-baseline gap-1.5 text-[10px] leading-tight text-zinc-400"
                        >
                          <span className="w-4 text-right text-zinc-500 font-bold tabular-nums shrink-0">
                            {p.no}
                          </span>
                          <span className="truncate">{p.name}</span>
                        </li>
                      ))}
                    </ul>
                    <ul className="space-y-1 pl-1">
                      {awaySubs.map((p, idx) => (
                        <li
                          key={`as-${idx}-${p.no}-${p.name}`}
                          className="flex items-baseline justify-end gap-1.5 text-[10px] leading-tight text-zinc-400 text-right"
                        >
                          <span className="truncate">{p.name}</span>
                          <span className="w-4 text-left text-zinc-500 font-bold tabular-nums shrink-0">
                            {p.no}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Teknik Sorumlu */}
              {(homeCoach || awayCoach) && (
                <div className="pt-2 border-t border-white/10">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 text-center mb-1">
                    Teknik Sorumlu
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-[10.5px] text-zinc-300 font-semibold">
                    <span className="pr-1.5 border-r border-white/10 truncate">
                      {homeCoach || "-"}
                    </span>
                    <span className="pl-1 text-right truncate">
                      {awayCoach || "-"}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
