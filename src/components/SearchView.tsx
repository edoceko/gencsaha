import { useId } from "react";
import { ChevronRight, RotateCcw, Search, Star } from "lucide-react";
import {
  formatFriendlyGroupTitle,
  getCategoryOptions,
  getGroupOptions,
  getMatchingTeamCandidates,
} from "../lib/selectors";
import { resolveTeamLogo } from "../lib/teamLogos";
import { useAppStore } from "../store/useAppStore";
import {
  APP_ICON_LOGO,
  type CategoryCode,
  type DatasetSnapshot,
} from "../types/gencsaha";
import { DropdownSelect } from "./DropdownSelect";

interface SearchViewProps {
  snapshot: DatasetSnapshot;
}

export function SearchView({ snapshot }: SearchViewProps) {
  const searchInputId = useId();
  const {
    filterMode,
    filters,
    favoriteKeys,
    setFilterMode,
    setCategoryCode,
    setGroupId,
    setQuery,
    resetFilters,
    toggleFavorite,
    openTeamDetail,
  } = useAppStore();

  const categories = getCategoryOptions(snapshot, "ALL");
  const groups = getGroupOptions(snapshot, "ALL", filters.categoryCode);

  const hasSearchCriteria =
    (filterMode === "SEARCH" && filters.query.trim().length >= 1) ||
    (filterMode === "CASCADE" &&
      (filters.categoryCode !== "ALL" || filters.groupId !== "ALL"));

  const matchingTeams = hasSearchCriteria
    ? getMatchingTeamCandidates(
        snapshot,
        {
          province: "ALL",
          categoryCode:
            filterMode === "CASCADE" ? filters.categoryCode : "ALL",
          groupId: filterMode === "CASCADE" ? filters.groupId : "ALL",
          query: filterMode === "SEARCH" ? filters.query : "",
        },
        60
      )
    : [];

  const favSet = new Set(favoriteKeys);

  return (
    <section aria-label="Kulüp ve Kategori Arama" className="space-y-4">
      <div className="ksk-card rounded-2xl p-4">
        {/* Mod Seçimi: Kulüp Arama / Kademeli Seçim */}
        <div
          role="tablist"
          aria-label="Arama modu"
          className="grid grid-cols-2 bg-black/50 p-1 rounded-xl border border-white/10 mb-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === "SEARCH"}
            onClick={() => setFilterMode("SEARCH")}
            className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors ${
              filterMode === "SEARCH"
                ? "bg-white text-black shadow-xs"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Kulüp Arama
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === "CASCADE"}
            onClick={() => setFilterMode("CASCADE")}
            className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors ${
              filterMode === "CASCADE"
                ? "bg-white text-black shadow-xs"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Kademeli Filtreleme
          </button>
        </div>

        {filterMode === "SEARCH" ? (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor={searchInputId}
                className="block text-[12px] font-medium text-zinc-400"
              >
                Kulüp veya Kategori Adı Yazın
              </label>
              {filters.query.trim() && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="inline-flex items-center gap-1 text-[12px] font-bold text-sky-300 hover:underline"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Temizle
                </button>
              )}
            </div>
            <div className="relative">
              <Search
                className="w-4 h-4 text-zinc-500 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id={searchInputId}
                type="search"
                value={filters.query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Örn: Kasımpaşa, Beşiktaş, Fenerbahçe, U17..."
                className="border border-white/15 rounded-lg py-3 pl-9 pr-3 w-full bg-[#141416] text-sm text-white placeholder:text-zinc-500 min-h-[44px]"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-zinc-400">
                Kategori ve Grup Seçerek Takımları Listeleyin
              </span>
              {(filters.categoryCode !== "ALL" ||
                filters.groupId !== "ALL") && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-[12px] font-bold text-sky-300 hover:underline"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Sıfırla
                </button>
              )}
            </div>
            <DropdownSelect
              label="Kategori Seçin"
              value={filters.categoryCode}
              placeholderOption="Kategori Seçin"
              options={categories.map((c) => ({
                value: c.code,
                label: c.name,
              }))}
              onChange={(val) => setCategoryCode(val as CategoryCode | "ALL")}
            />
            <DropdownSelect
              label="Grup Seçin"
              value={filters.groupId}
              placeholderOption="Tüm Gruplar"
              options={groups.map((g) => ({
                value: g.id,
                label: formatFriendlyGroupTitle(g.category_name, g.group_name),
              }))}
              onChange={setGroupId}
            />
          </div>
        )}
      </div>

      {/* Sonuçlar */}
      {hasSearchCriteria && (
        <div className="ksk-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-white">
              Arama Sonuçları ({matchingTeams.length} Takım)
            </h2>
            <span className="text-[11px] text-zinc-400">
              ⭐ Favoriye Ekle / Çıkar
            </span>
          </div>

          {matchingTeams.length === 0 ? (
            <p className="text-xs text-zinc-400 py-4 text-center">
              Aradığınız kritere uygun kulüp veya kategori bulunamadı.
            </p>
          ) : (
            <ul className="divide-y divide-white/10">
              {matchingTeams.map((t) => {
                const isFav = favSet.has(t.key);
                return (
                  <li
                    key={t.key}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => openTeamDetail(t.teamId, t.groupId)}
                      className="flex-1 flex items-center gap-2.5 text-left hover:text-sky-300 min-w-0 py-1"
                    >
                      <img
                        src={resolveTeamLogo(t.teamName)}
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
                        className="w-8 h-8 rounded-lg object-contain bg-[#141416] p-0.5 border border-white/10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-bold text-white block truncate">
                          {t.teamName}
                        </span>
                        <span className="text-xs text-zinc-400 block truncate">
                          {t.friendlyGroupTitle}
                          {t.rank !== null ? ` • ${t.rank}. Sıra` : ""}
                        </span>
                      </div>
                      <ChevronRight
                        className="w-4 h-4 text-zinc-500 shrink-0"
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      aria-pressed={isFav}
                      aria-label={
                        isFav
                          ? `${t.teamName} (${t.friendlyGroupTitle}) favorilerden çıkar`
                          : `${t.teamName} (${t.friendlyGroupTitle}) favorilere ekle`
                      }
                      onClick={() => toggleFavorite(t.teamId, t.groupId)}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-white/10 shrink-0"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          isFav ? "fill-white text-white" : "text-zinc-500"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
