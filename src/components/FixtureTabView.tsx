import { useMemo, useState } from "react";
import { Calendar, CheckCircle2, RefreshCw, Star } from "lucide-react";
import {
  formatFriendlyGroupTitle,
  formatMatchDateTime,
  getMatchStatusBadge,
  isAwaitingResultMatch,
  isWithdrawnMatch,
} from "../lib/selectors";
import { buildMatchSharePayload, canShareMatch } from "../lib/share";
import { resolveTeamLogo } from "../lib/teamLogos";
import { useAppStore } from "../store/useAppStore";
import {
  APP_ICON_LOGO,
  CATEGORY_ORDER,
  type CategoryCode,
  type DatasetSnapshot,
} from "../types/gencsaha";
import { MatchEventsBlock } from "./MatchEventsBlock";
import { ShareTriggerButton } from "./ShareTriggerButton";
import { VenueLocationBar } from "./VenueLocationBar";

interface FixtureTabViewProps {
  snapshot: DatasetSnapshot;
}

type FixturePeriod = "WEEKLY" | "MONTHLY" | "COMPLETED";
type AgeFilter = "ALL" | CategoryCode;

export function FixtureTabView({ snapshot }: FixtureTabViewProps) {
  const {
    favoriteKeys,
    loading,
    loadSnapshot,
    toggleFavorite,
    openTeamDetail,
    openShare,
  } = useAppStore();

  const [period, setPeriod] = useState<FixturePeriod>("WEEKLY");
  const [ageFilter, setAgeFilter] = useState<AgeFilter>("ALL");
  const [onlyKasimpasa, setOnlyKasimpasa] = useState(true);
  const [limit, setLimit] = useState(40);

  const favSet = useMemo(() => new Set(favoriteKeys), [favoriteKeys]);

  const filteredMatches = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const minTs = startOfToday.getTime();

    return snapshot.matches
      .filter((m) => {
        if (ageFilter !== "ALL" && m.category_code !== ageFilter) return false;
        if (onlyKasimpasa && !m.is_kasimpasa_match) {
          const h = m.home_team_name.toLocaleLowerCase("tr");
          const a = m.away_team_name.toLocaleLowerCase("tr");
          if (!h.includes("kasımpaşa") && !a.includes("kasımpaşa")) {
            return false;
          }
        }

        if (period === "WEEKLY") {
          if (
            m.status !== "SCHEDULED" ||
            !m.scheduled_at ||
            isWithdrawnMatch(m) ||
            isAwaitingResultMatch(m)
          ) {
            return false;
          }
          const ts = Date.parse(m.scheduled_at);
          return !Number.isNaN(ts) && ts >= minTs;
        }
        if (period === "COMPLETED") {
          return (
            (m.status === "COMPLETED" || m.status === "WALKOVER") &&
            m.home_goals !== null &&
            m.away_goals !== null
          );
        }
        return !isWithdrawnMatch(m);
      })
      .sort((a, b) => {
        const ta = a.scheduled_at ? Date.parse(a.scheduled_at) : 0;
        const tb = b.scheduled_at ? Date.parse(b.scheduled_at) : 0;
        if (period === "WEEKLY") {
          return ta - tb;
        }
        return tb - ta;
      });
  }, [snapshot, period, ageFilter, onlyKasimpasa]);

  const visible = filteredMatches.slice(0, limit);
  const syncedTimeLabel = formatMatchDateTime(snapshot.generated_at);

  return (
    <section
      aria-label="Kasımpaşa SK Haftalık ve Aylık Fikstür Bülteni"
      className="space-y-4"
    >
      {/* Senkronizasyon ve Filtre Kartı */}
      <div className="ksk-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <CheckCircle2
                className="w-4 h-4 text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <h1 className="text-sm font-bold text-white truncate">
                Kasımpaşa SK Fikstür Bülteni
              </h1>
            </div>
            <p className="text-[12px] text-zinc-400 mt-0.5">
              TFF verileriyle güncellendi (Son kontrol: {syncedTimeLabel})
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadSnapshot({ forceRevalidate: true })}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-black/50 hover:bg-[#0D2B6B] border border-white/15 px-3 py-2 text-xs font-bold text-white shrink-0 min-h-[38px]"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Güncelle</span>
          </button>
        </div>

        {/* Dönem Seçici */}
        <div
          role="tablist"
          aria-label="Fikstür dönemi"
          className="grid grid-cols-3 bg-black/50 p-1 rounded-xl border border-white/10"
        >
          {(
            [
              { id: "WEEKLY", label: "Haftalık Program" },
              { id: "COMPLETED", label: "Sonuçlananlar" },
              { id: "MONTHLY", label: "Aylık Bülten" },
            ] as const
          ).map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setPeriod(tab.id);
                  setLimit(40);
                }}
                className={`min-h-[36px] rounded-lg text-[12px] font-bold transition-colors ${
                  active
                    ? "bg-white text-black shadow-xs"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Yaş Kategorisi Hızlı Geçişi */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {(["ALL", ...CATEGORY_ORDER] as const).map((cat) => {
            const active = ageFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setAgeFilter(cat);
                  setLimit(40);
                }}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#0D2B6B] text-white border border-white/25 font-extrabold"
                    : "bg-black/40 text-zinc-400 border border-white/10 hover:text-white"
                }`}
              >
                {cat === "ALL" ? "Tümü" : cat}
              </button>
            );
          })}
        </div>

        {/* Kasımpaşa / Grup Tüm Maçlar */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-pressed={onlyKasimpasa}
            onClick={() => {
              setOnlyKasimpasa(true);
              setLimit(40);
            }}
            className={`px-3 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors ${
              onlyKasimpasa
                ? "bg-white text-black font-extrabold"
                : "bg-black/40 text-zinc-400 border border-white/10 hover:text-white"
            }`}
          >
            Sadece Kasımpaşa
          </button>
          <button
            type="button"
            aria-pressed={!onlyKasimpasa}
            onClick={() => {
              setOnlyKasimpasa(false);
              setLimit(40);
            }}
            className={`px-3 py-1 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors ${
              !onlyKasimpasa
                ? "bg-white text-black font-extrabold"
                : "bg-black/40 text-zinc-400 border border-white/10 hover:text-white"
            }`}
          >
            Grup Tüm Maçlar
          </button>
        </div>
      </div>

      {/* Maç Kartları */}
      {visible.length === 0 ? (
        <div className="ksk-card rounded-2xl p-6 text-center">
          <p className="text-sm font-semibold text-zinc-400">
            Bu dönemde kayıtlı müsabaka bulunamadı.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((m) => {
            const isCompleted =
              (m.status === "COMPLETED" || m.status === "WALKOVER") &&
              m.home_goals !== null &&
              m.away_goals !== null;
            const statusBadge = getMatchStatusBadge(m);
            const homeKey = `${m.home_team_id}::${m.group_id}`;
            const awayKey = `${m.away_team_id}::${m.group_id}`;
            const isHomeFav = favSet.has(homeKey);
            const isAwayFav = favSet.has(awayKey);

            return (
              <li
                key={m.id}
                className={`ksk-card rounded-2xl p-4 space-y-2.5 ${
                  statusBadge.tone === "awaiting"
                    ? "ring-1 ring-amber-400/30"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-bold text-sky-300 truncate">
                    {formatFriendlyGroupTitle(m.category_name, m.group_name)}
                    {m.round_label ? ` • ${m.round_label}` : ""}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isCompleted && statusBadge.tone !== "scheduled" && (
                      <span className="rounded-full bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-bold text-amber-300 whitespace-nowrap shrink-0">
                        {statusBadge.label}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-zinc-400">
                      <Calendar className="w-3 h-3" aria-hidden="true" />
                      <span>{formatMatchDateTime(m.scheduled_at)}</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(m.home_team_id, m.group_id)}
                      aria-pressed={isHomeFav}
                      aria-label={`${m.home_team_name} favori`}
                      className="p-0.5 shrink-0"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          isHomeFav ? "fill-white text-white" : "text-zinc-600"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => openTeamDetail(m.home_team_id, m.group_id)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-white hover:text-sky-300 text-left min-w-0"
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
                      <span className="truncate">{m.home_team_name}</span>
                    </button>
                  </div>

                  {isCompleted ? (
                    <span className="px-2.5 py-1 rounded-lg bg-[#0D2B6B] border border-white/20 text-white text-xs font-black tabular-nums shrink-0">
                      {m.home_goals} - {m.away_goals}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-lg bg-black/50 border border-white/10 text-zinc-400 text-[12px] font-bold shrink-0">
                      VS
                    </span>
                  )}

                  <div className="flex items-center justify-end gap-1.5 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => openTeamDetail(m.away_team_id, m.group_id)}
                      className="inline-flex items-center justify-end gap-1.5 text-xs font-bold text-white hover:text-sky-300 text-right min-w-0"
                    >
                      <span className="truncate">{m.away_team_name}</span>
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
                    <button
                      type="button"
                      onClick={() => toggleFavorite(m.away_team_id, m.group_id)}
                      aria-pressed={isAwayFav}
                      aria-label={`${m.away_team_name} favori`}
                      className="p-0.5 shrink-0"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          isAwayFav ? "fill-white text-white" : "text-zinc-600"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>

                {isCompleted && <MatchEventsBlock events={m.events} compact />}

                {!isCompleted && m.venue_name && (
                  <VenueLocationBar
                    venueName={m.venue_name}
                    showMapLinks={statusBadge.tone === "scheduled"}
                  />
                )}

                {canShareMatch(m) && (
                  <div className="pt-1 flex justify-end">
                    <ShareTriggerButton
                      label="Paylaş"
                      variant="ghost"
                      ariaLabel={`${m.home_team_name} - ${m.away_team_name} maçını paylaş`}
                      onClick={() => openShare(buildMatchSharePayload(m))}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {filteredMatches.length > visible.length && (
        <button
          type="button"
          onClick={() => setLimit((prev) => prev + 40)}
          className="w-full rounded-xl bg-[#222224] hover:bg-[#2A2A2D] border border-white/15 py-3 text-xs font-bold text-white min-h-[44px]"
        >
          Daha Fazla Göster ({filteredMatches.length - visible.length} maç daha)
        </button>
      )}
    </section>
  );
}
