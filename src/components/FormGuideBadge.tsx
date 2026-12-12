import type { TeamFormEntry } from "../types/gencsaha";

interface FormGuideBadgeProps {
  entries: TeamFormEntry[];
  onSelectMatch?: (matchId: string) => void;
}

const RESULT_STYLE: Record<TeamFormEntry["result"], string> = {
  G: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/35",
  B: "bg-amber-400/20 text-amber-200 border-amber-300/40 hover:bg-amber-400/35",
  M: "bg-rose-500/20 text-rose-300 border-rose-400/40 hover:bg-rose-500/35",
};

export function FormGuideBadge({
  entries,
  onSelectMatch,
}: FormGuideBadgeProps) {
  if (entries.length === 0) {
    return (
      <span className="text-[11px] font-medium text-slate-400">
        Son 5 maç yok
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1" aria-label="Son 5 maç formu">
      {entries.map((entry) => (
        <button
          key={entry.match_id}
          type="button"
          onClick={() => onSelectMatch?.(entry.match_id)}
          title={`${entry.opponent_name} (${entry.score_label})`}
          className={`w-6 h-6 rounded-md border text-[11px] font-extrabold flex items-center justify-center transition-colors cursor-pointer ${RESULT_STYLE[entry.result]}`}
        >
          {entry.result}
        </button>
      ))}
    </div>
  );
}
