import { useMemo, useState } from "react";
import { Calendar, CheckCircle2, Share2 } from "lucide-react";
import { formatMatchDateTime } from "../lib/selectors";
import { buildMatchSharePayload } from "../lib/share";
import { useAppStore } from "../store/useAppStore";
import {
  CATEGORY_ORDER,
  type CategoryCode,
  type DatasetSnapshot,
  type Match,
} from "../types/gencsaha";
import { VenueLocationBar } from "./VenueLocationBar";

interface FixtureTabViewProps {
  snapshot: DatasetSnapshot;
  onSelectMatch: (match: Match) => void;
}

type FixturePeriod = "UPCOMING" | "COMPLETED" | "ALL";

export function FixtureTabView({
  snapshot,
  onSelectMatch,
}: FixtureTabViewProps) {
  const openShare = useAppStore((s) => s.openShare);
  const [period, setPeriod] = useState<FixturePeriod>("UPCOMING");
  const [ageFilter, setAgeFilter] = useState<CategoryCode | "ALL">("ALL");
  const [onlyKasimpasa, setOnlyKasimpasa] = useState(true);
  const [limit, setLimit] = useState(30);

  const filteredMatches = useMemo(() => {
    const nowTs = Date.now() - 3 * 60 * 60 * 1000;
    return snapshot.matches
      .filter((m) => {
        if (onlyKasimpasa && !m.is_kasimpasa_match) return false;
        if (ageFilter !== "ALL" && m.category_code !== ageFilter) return false;
        if (period === "UPCOMING") {
          return (
            m.status === "SCHEDULED" &&
            (!m.scheduled_at || Date.parse(m.scheduled_at) >= nowTs)
          );
        }
        if (period === "COMPLETED") {
          return m.status === "COMPLETED";
        }
        return true;
      })
      .sort((a, b) => {
        const ta = a.scheduled_at ? Date.parse(a.scheduled_at) : a.week * 1e9;
        const tb = b.scheduled_at ? Date.parse(b.scheduled_at) : b.week * 1e9;
        return period === "COMPLETED" ? tb - ta : ta - tb;
      });
  }, [snapshot, period, ageFilter, onlyKasimpasa]);

  const visible = filteredMatches.slice(0, limit);
  const syncedDate = new Date(snapshot.generated_at).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <section aria-label="Fikstür Bülteni" className="space-y-4">
      <div className="rounded-2xl bg-[#062052] border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2
                className="w-4 h-4 text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <h1 className="font-brand text-sm font-extrabold text-white">
                TFF Gelişim Ligleri Fikstürü
              </h1>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Son TFF senkronizasyonu: {syncedDate}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setOnlyKasimpasa((v) => !v)}
            aria-pressed={onlyKasimpasa}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition-colors shrink-0 ${
              onlyKasimpasa
                ? "bg-white text-[#012169] border-white"
                : "bg-[#011640] text-slate-300 border-white/15"
            }`}
          >
            {onlyKasimpasa ? "Sadece Kasımpaşa" : "Tüm Grup"}
          </button>
        </div>

        {/* Period Switcher */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#011640] p-1 border border-white/10">
          {(
            [
              { id: "UPCOMING", label: "Gelecek" },
              { id: "COMPLETED", label: "Oynanan" },
              { id: "ALL", label: "Tüm Sezon" },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPeriod(p.id);
                setLimit(30);
              }}
              className={`py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                period === p.id
                  ? "bg-[#1D63DC] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Age Category Filter */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {(["ALL", ...CATEGORY_ORDER] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setAgeFilter(cat);
                setLimit(30);
              }}
              className={`px-3 py-1 rounded-xl text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                ageFilter === cat
                  ? "bg-white text-[#012169]"
                  : "bg-[#011640] text-slate-300 border border-white/10"
              }`}
            >
              {cat === "ALL" ? "Tümü" : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Match Cards */}
      {visible.length === 0 ? (
        <div className="rounded-2xl bg-[#062052] border border-white/10 p-6 text-center text-xs text-slate-300">
          Seçili filtrede maç bulunamadı.
        </div>
      ) : (
        <div className="space-y-2.5">
          {visible.map((m) => (
            <article
              key={m.id}
              className={`rounded-2xl border p-3.5 space-y-2.5 ${
                m.is_kasimpasa_match
                  ? "bg-gradient-to-br from-[#062052] to-[#092968] border-sky-400/30"
                  : "bg-[#062052] border-white/10"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider">
                <span className="text-sky-300">
                  {m.category_code} • {m.round_label}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-300 normal-case font-semibold">
                  <Calendar className="w-3 h-3 text-sky-400" aria-hidden="true" />
                  {formatMatchDateTime(m.scheduled_at)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onSelectMatch(m)}
                className="w-full flex items-center justify-between gap-2 text-left hover:bg-white/5 rounded-xl p-1 -m-1 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p
                    className={`text-xs font-extrabold truncate ${
                      m.home_team_name.includes("Kasımpaşa")
                        ? "text-sky-300"
                        : "text-white"
                    }`}
                  >
                    {m.home_team_name}
                  </p>
                  <p
                    className={`text-xs font-extrabold truncate ${
                      m.away_team_name.includes("Kasımpaşa")
                        ? "text-sky-300"
                        : "text-white"
                    }`}
                  >
                    {m.away_team_name}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-brand text-base font-black text-white bg-[#011640] border border-white/15 rounded-xl px-3 py-1.5 tabular-nums">
                    {m.status === "COMPLETED" && m.home_goals !== null
                      ? `${m.home_goals} - ${m.away_goals}`
                      : "VS"}
                  </span>
                </div>
              </button>

              {m.venue_name && <VenueLocationBar venueName={m.venue_name} />}

              <div className="flex items-center justify-between pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => onSelectMatch(m)}
                  className="text-[11px] font-bold text-sky-300 hover:text-white"
                >
                  {m.detail ? "Kadro, Goller & Detay →" : "Maç Detayı →"}
                </button>
                <button
                  type="button"
                  onClick={() => openShare(buildMatchSharePayload(m))}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-300 hover:text-white"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Paylaş
                </button>
              </div>
            </article>
          ))}

          {filteredMatches.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((prev) => prev + 30)}
              className="w-full rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 py-2.5 text-xs font-extrabold text-sky-200"
            >
              Daha Fazla Göster ({filteredMatches.length - limit} maç kaldı)
            </button>
          )}
        </div>
      )}
    </section>
  );
}
