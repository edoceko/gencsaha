import { Check, Minus, X } from "lucide-react";
import type { TeamFormEntry } from "../types/gencsaha";

interface FormGuideBadgeProps {
  entries: TeamFormEntry[];
  selectedMatchId?: string | null;
  onSelectMatch?: (matchId: string) => void;
}

export function FormGuideBadge({
  entries,
  selectedMatchId,
  onSelectMatch,
}: FormGuideBadgeProps) {
  const padded: Array<TeamFormEntry | null> = [...entries.slice(-5)];
  while (padded.length < 5) {
    padded.push(null);
  }

  return (
    <div className="flex flex-col items-start">
      <span className="text-[12px] font-semibold text-zinc-400 mb-1.5">
        Son 5 Maç:
      </span>
      <div className="flex items-start gap-2">
        {padded.map((entry, idx) => {
          if (!entry) {
            return (
              <div
                key={`empty-${idx}`}
                className="flex flex-col items-center"
                aria-hidden="true"
              >
                <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold text-zinc-600 bg-white/5 border border-white/10">
                  -
                </span>
                <span className="text-[11px] text-zinc-600 mt-0.5">-</span>
              </div>
            );
          }

          const isWin = entry.result === "G";
          const isDraw = entry.result === "B";
          const isSelected = selectedMatchId === entry.match_id;
          const resultLabel = isWin
            ? "Galibiyet"
            : isDraw
              ? "Beraberlik"
              : "Mağlubiyet";
          const label = `${entry.opponent_name} maçına git (${resultLabel} ${entry.score_label})`;

          return (
            <button
              key={entry.match_id}
              type="button"
              onClick={() => onSelectMatch?.(entry.match_id)}
              title={`${entry.opponent_name} (${entry.score_label}) — Maç detayına git`}
              aria-label={label}
              className="group flex flex-col items-center focus:outline-none cursor-pointer"
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-white shadow-xs transition-all group-hover:scale-110 group-active:scale-95 ${
                  isWin
                    ? "bg-emerald-500 group-hover:bg-emerald-400"
                    : isDraw
                      ? "bg-zinc-500 group-hover:bg-zinc-400"
                      : "bg-[#D61F26] group-hover:bg-red-500"
                } ${
                  isSelected
                    ? "ring-2 ring-offset-2 ring-offset-[#222224] ring-white scale-110"
                    : ""
                }`}
              >
                {isWin ? (
                  <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                ) : isDraw ? (
                  <Minus className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                )}
              </span>
              <span className="text-[11px] font-semibold text-zinc-300 group-hover:text-white mt-0.5 tabular-nums transition-colors">
                {entry.score_label}
              </span>
              {typeof entry.is_home === "boolean" && (
                <span className="text-[9px] font-bold text-zinc-500 leading-none">
                  {entry.is_home ? "E" : "D"}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
