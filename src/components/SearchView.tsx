import { useMemo, useState } from "react";
import { Search, Star, X } from "lucide-react";
import { formatFriendlyGroupTitle } from "../lib/selectors";
import { useAppStore } from "../store/useAppStore";
import {
  CATEGORY_ORDER,
  type CategoryCode,
  type DatasetSnapshot,
} from "../types/gencsaha";
import { TeamCrest } from "./TeamCrest";

interface SearchViewProps {
  snapshot: DatasetSnapshot;
}

export function SearchView({ snapshot }: SearchViewProps) {
  const favoriteKeys = useAppStore((s) => s.favoriteKeys);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const openTeamDetail = useAppStore((s) => s.openTeamDetail);

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryCode | "ALL">(
    "ALL"
  );

  const favSet = new Set(favoriteKeys);

  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    const items: Array<{
      key: string;
      teamId: string;
      teamName: string;
      isKasimpasa: boolean;
      groupId: string;
      categoryCode: CategoryCode;
      groupLabel: string;
      rank: number;
      points: number;
    }> = [];

    for (const group of snapshot.groups) {
      if (categoryFilter !== "ALL" && group.category_code !== categoryFilter) {
        continue;
      }
      const rows = snapshot.standings_by_group[group.id] ?? [];
      for (const row of rows) {
        if (
          q &&
          !row.team_name.toLocaleLowerCase("tr").includes(q) &&
          !group.category_name.toLocaleLowerCase("tr").includes(q)
        ) {
          continue;
        }
        items.push({
          key: `${row.team_id}::${group.id}`,
          teamId: row.team_id,
          teamName: row.team_name,
          isKasimpasa: row.is_kasimpasa,
          groupId: group.id,
          categoryCode: group.category_code,
          groupLabel: formatFriendlyGroupTitle(
            group.category_name,
            group.group_name
          ),
          rank: row.rank,
          points: row.points,
        });
      }
    }

    return items.sort((a, b) => {
      if (a.isKasimpasa !== b.isKasimpasa) return a.isKasimpasa ? -1 : 1;
      const ca = CATEGORY_ORDER.indexOf(a.categoryCode);
      const cb = CATEGORY_ORDER.indexOf(b.categoryCode);
      if (ca !== cb) return ca - cb;
      return a.rank - b.rank;
    });
  }, [snapshot, query, categoryFilter]);

  return (
    <section aria-label="Takım ve Grup Arama" className="space-y-4">
      <div className="rounded-2xl bg-[#062052] border border-white/10 p-3.5 space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-sky-300 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kulüp veya yaş grubu ara (ör. Kasımpaşa, U17)…"
            className="w-full rounded-xl bg-[#011640] border border-white/15 focus:border-sky-400 pl-10 pr-9 py-2.5 text-xs text-white placeholder:text-slate-400 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Aramayı temizle"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {(["ALL", ...CATEGORY_ORDER] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? "bg-white text-[#012169]"
                  : "bg-[#011640] text-slate-300 border border-white/10 hover:text-white"
              }`}
            >
              {cat === "ALL" ? "Tümü" : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[11px] font-semibold text-slate-400 px-1">
          {results.length} takım listeleniyor (favoriye eklemek için ⭐ dokun)
        </p>
        {results.map((item) => {
          const isFav = favSet.has(item.key);
          return (
            <div
              key={item.key}
              className={`rounded-2xl border p-3 flex items-center justify-between gap-3 ${
                item.isKasimpasa
                  ? "bg-gradient-to-r from-[#012169] to-[#092968] border-sky-400/35"
                  : "bg-[#062052] border-white/10"
              }`}
            >
              <button
                type="button"
                onClick={() => openTeamDetail(item.teamId, item.groupId)}
                className="flex items-center gap-3 min-w-0 text-left flex-1"
              >
                <TeamCrest
                  name={item.teamName}
                  isKasimpasa={item.isKasimpasa}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white truncate">
                    {item.teamName}
                  </p>
                  <p className="text-[11px] text-sky-200 truncate">
                    {item.groupLabel} • {item.rank}. Sıra ({item.points} P)
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleFavorite(item.teamId, item.groupId)}
                aria-label={isFav ? "Favorilerden çıkar" : "Favorilere ekle"}
                aria-pressed={isFav}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 flex items-center justify-center shrink-0"
              >
                <Star
                  className={`w-4 h-4 ${
                    isFav ? "fill-sky-400 text-sky-400" : "text-slate-400"
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
