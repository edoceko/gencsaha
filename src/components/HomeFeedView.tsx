import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Award,
  BellRing,
  Calendar,
  ChevronRight,
  Flame,
  Newspaper,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import {
  formatFriendlyGroupTitle,
  formatMatchDateTime,
} from "../lib/selectors";
import { buildNewsSharePayload } from "../lib/share";
import { resolveTeamLogo } from "../lib/teamLogos";
import { useAppStore } from "../store/useAppStore";
import {
  APP_ICON_LOGO,
  KASIMPASA_CREST,
  type DatasetSnapshot,
} from "../types/gencsaha";
import { ShareTriggerButton } from "./ShareTriggerButton";

interface HomeFeedViewProps {
  snapshot: DatasetSnapshot;
}

type NewsCategory =
  | "ALL"
  | "NATIONAL_TEAM"
  | "TRANSFER"
  | "BULLETIN"
  | "TOURNAMENT";

interface YouthNewsItem {
  id: string;
  category: Exclude<NewsCategory, "ALL">;
  categoryLabel: string;
  ageGroupTag: string;
  title: string;
  summary: string;
  fullText: string;
  publishedAt: string;
  relatedClubKeywords: string[];
}

const YOUTH_NEWS_ITEMS: YouthNewsItem[] = [
  {
    id: "ksk-kemerburgaz-bulten",
    category: "BULLETIN",
    categoryLabel: "Kulüp Bülteni",
    ageGroupTag: "U13 – U19 Altyapı",
    title: "Kasımpaşa SK Altyapı Haftalık TFF Maç Programı Güncellendi",
    summary:
      "Kemerburgaz Tesisleri ve deplasmanda oynanacak U13, U14, U15, U16, U17 Gelişim Ligi ile U19 PAF Ligi karşılaşmaları TFF verileriyle senkronize edildi.",
    fullText:
      "Kasımpaşa Spor Kulübü Futbol Akademisi'nin U13'ten U19 PAF Ligi'ne kadar tüm yaş kategorilerindeki resmi fikstürleri, puan durumları ve saha bilgileri Türkiye Futbol Federasyonu (tff.org) üzerinden güncel olarak aktarılıyor. Kemerburgaz Tesisleri'nde (Mimar Sinan Mah. Bahçeköy Cad. Çatal Çiftlik Sok. No:26 Kemerburgaz / Eyüp / İstanbul) oynanan iç saha maçlarına harita bağlantılarıyla tek dokunuşta ulaşabilirsiniz.",
    publishedAt: "Güncel",
    relatedClubKeywords: ["Kasımpaşa"],
  },
  {
    id: "ksk-u17-u19-milli-davet",
    category: "NATIONAL_TEAM",
    categoryLabel: "Milli Takım",
    ageGroupTag: "U17 & U19 PAF",
    title: "U17 ve U19 Genç Milli Takım Gelişim Kampı Süreci",
    summary:
      "TFF U19 PAF Ligi ve U17 Gelişim Ligi 1. Grup'ta öne çıkan Kasımpaşa SK altyapı oyuncuları genç milli takım gözlem listesinde yakından takip ediliyor.",
    fullText:
      "UEFA U17 ve U19 Avrupa Şampiyonası hazırlıkları kapsamında TFF Genç Milli Takım antrenörleri, İstanbul Süper Lig kulüplerinin yer aldığı 1. Grup ve PAF Ligi müsabakalarını düzenli olarak izliyor. Kasımpaşa A.Ş. akademi kadroları yüksek tempolu oyun yapısıyla dikkat çekiyor.",
    publishedAt: "TFF Bülteni",
    relatedClubKeywords: ["Kasımpaşa"],
  },
  {
    id: "ksk-akademi-gelisim",
    category: "TRANSFER",
    categoryLabel: "Akademi & Kadro",
    ageGroupTag: "U14 & U15 Gelişim",
    title: "Kemerburgaz Futbol Akademisi U14 ve U15 Gelişim Programı",
    summary:
      "Kasımpaşa SK altyapı koordinatörlüğü, U13–U15 yaş gruplarında teknik gelişim ve bireysel oyuncu takip programlarını sezon boyunca sürdürüyor.",
    fullText:
      "Kemerburgaz Tesisleri'nde yürütülen akademi yapılanmasında U13, U14 ve U15 takımlarının resmi TFF Gelişim Ligi maç yükleri ve performans metrikleri düzenli olarak izlenerek üst yaş kategorilerine geçiş süreci planlanıyor.",
    publishedAt: "Akademi",
    relatedClubKeywords: ["Kasımpaşa"],
  },
  {
    id: "ksk-finaller-statu",
    category: "TOURNAMENT",
    categoryLabel: "Turnuva & Statü",
    ageGroupTag: "1. Grup & Finaller",
    title: "TFF Gelişim Ligleri 1. Grup ve Türkiye Finalleri Katılım Statüsü",
    summary:
      "Kasımpaşa A.Ş.'nin mücadele ettiği 1. Grup'ta sezonu üst sıralarda tamamlayan takımlar Türkiye Finalleri Play-Off etabına yükselecek.",
    fullText:
      "2026-2027 TFF Gelişim Ligleri statüsüne göre gruplarında ilk sıraları alan akademi takımları tek maç eleme usulüyle oynanacak Son 16 ve Türkiye Finalleri etabına katılma hakkı kazanıyor. U19 PAF Ligi şampiyonu ise UEFA Gençlik Ligi bileti alıyor.",
    publishedAt: "Sezon Statüsü",
    relatedClubKeywords: ["Kasımpaşa"],
  },
];

const CATEGORY_FILTERS: Array<{ id: NewsCategory; label: string }> = [
  { id: "ALL", label: "Tümü" },
  { id: "BULLETIN", label: "Bülten" },
  { id: "NATIONAL_TEAM", label: "Milli Takım" },
  { id: "TRANSFER", label: "Akademi" },
  { id: "TOURNAMENT", label: "Statü" },
];

export function HomeFeedView({ snapshot }: HomeFeedViewProps) {
  const [activeCategory, setActiveCategory] = useState<NewsCategory>("ALL");
  const [expandedNewsId, setExpandedNewsId] = useState<string | null>(null);
  const openTeamDetail = useAppStore((s) => s.openTeamDetail);
  const setBottomTab = useAppStore((s) => s.setBottomTab);
  const openShare = useAppStore((s) => s.openShare);

  const visibleNews = useMemo(() => {
    if (activeCategory === "ALL") return YOUTH_NEWS_ITEMS;
    return YOUTH_NEWS_ITEMS.filter((n) => n.category === activeCategory);
  }, [activeCategory]);

  // Kasımpaşa SK live standings summary across U19, U17, U16, U15, U14, U13
  const kasimpasaSummary = useMemo(() => {
    const items: Array<{
      teamId: string;
      teamName: string;
      groupId: string;
      groupLabel: string;
      rank: number;
      played: number;
      won: number;
      drawn: number;
      lost: number;
      points: number;
    }> = [];

    const orderedGroups = [...snapshot.groups].sort(
      (a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99)
    );

    for (const group of orderedGroups) {
      const rows = snapshot.standings_by_group[group.id] ?? [];
      const ksk = rows.find((r) =>
        r.team_name.toLocaleLowerCase("tr").includes("kasımpaşa")
      );
      if (ksk) {
        items.push({
          teamId: ksk.team_id,
          teamName: ksk.team_name,
          groupId: group.id,
          groupLabel: formatFriendlyGroupTitle(
            group.category_name,
            group.group_name
          ),
          rank: ksk.rank,
          played: ksk.played,
          won: ksk.won,
          drawn: ksk.drawn,
          lost: ksk.lost,
          points: ksk.points,
        });
      }
    }
    return items;
  }, [snapshot]);

  const handleOpenClubByKeyword = (keyword: string) => {
    const lower = keyword.toLocaleLowerCase("tr");
    const team = snapshot.teams.find((t) =>
      t.name.toLocaleLowerCase("tr").includes(lower)
    );
    if (team) {
      openTeamDetail(team.id);
    }
  };

  return (
    <section aria-label="Kasımpaşa SK Altyapı Gündemi" className="space-y-4">
      {/* Üst Hero Bandı (Kasımpaşa Lacivert + Siyah + Beyaz) */}
      <div className="ksk-card-hero text-white rounded-2xl p-4 shadow-lg">
        <div className="flex items-center gap-3">
          <img
            src={KASIMPASA_CREST}
            alt="Kasımpaşa SK Arması"
            className="w-12 h-12 object-contain shrink-0 drop-shadow"
          />
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kasımpaşa SK Altyapı Gündemi</span>
            </span>
            <h1 className="text-base font-extrabold leading-snug text-white">
              U13–U17 Gelişim Ligleri ve U19 PAF
            </h1>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Kemerburgaz Tesisleri ve deplasman fikstürü, canlı puan durumları
              ve TFF resmi maç sonuçları.
            </p>
            <p className="text-[10.5px] text-zinc-400 tabular-nums pt-0.5">
              Son TFF Senkronizasyonu: {formatMatchDateTime(snapshot.generated_at)}
            </p>
          </div>
        </div>
      </div>

      {/* Kasımpaşa SK Kategorilerinin Canlı Puan Özeti */}
      {kasimpasaSummary.length > 0 && (
        <div className="ksk-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white inline-flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <span>Kasımpaşa SK — Tüm Yaş Grupları</span>
            </h2>
            <button
              type="button"
              onClick={() => setBottomTab("FAVORITES")}
              className="text-xs font-extrabold text-sky-300 hover:text-white inline-flex items-center gap-0.5"
            >
              <span>Kartlar</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <ul className="divide-y divide-white/10">
            {kasimpasaSummary.map((item) => (
              <li
                key={`${item.teamId}::${item.groupId}`}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => openTeamDetail(item.teamId, item.groupId)}
                  className="inline-flex items-center gap-2.5 text-left hover:text-sky-300 min-w-0"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#0D2B6B] border border-white/15 text-white text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                    {item.rank}.
                  </span>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-white block truncate">
                      {item.groupLabel}
                    </span>
                    <span className="text-[11px] text-zinc-400 block truncate tabular-nums">
                      {item.played} Maç • {item.won}G {item.drawn}B {item.lost}M
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openTeamDetail(item.teamId, item.groupId, {
                      initialSubTab: "STANDINGS",
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-white text-black px-2.5 py-1 text-[12px] font-extrabold shrink-0 tabular-nums hover:bg-zinc-200 transition-colors"
                >
                  <Trophy className="w-3 h-3 text-[#0D2B6B]" aria-hidden="true" />
                  <span>{item.points} P</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Haber Kategori Filtreleri */}
      <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
        {CATEGORY_FILTERS.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <motion.button
              key={cat.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              aria-pressed={active}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center justify-center text-center leading-tight px-1 py-1.5 rounded-xl text-[11px] sm:text-[12px] font-bold transition-colors min-h-[40px] ${
                active
                  ? "bg-white text-black font-extrabold shadow-2xs"
                  : "bg-[#222224] text-zinc-300 border border-white/10 hover:bg-[#2A2A2D]"
              }`}
            >
              {cat.label}
            </motion.button>
          );
        })}
      </div>

      {/* Haber Kartları */}
      <div className="space-y-3">
        {visibleNews.map((item, idx) => {
          const isExpanded = expandedNewsId === item.id;
          return (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.16) }}
              className="ksk-card rounded-2xl p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      item.category === "NATIONAL_TEAM"
                        ? "bg-[#0D2B6B] text-white"
                        : item.category === "TRANSFER"
                          ? "bg-emerald-950 text-emerald-300 border border-emerald-500/30"
                          : item.category === "BULLETIN"
                            ? "bg-white text-black"
                            : "bg-zinc-800 text-zinc-200 border border-white/10"
                    }`}
                  >
                    {item.category === "NATIONAL_TEAM" && (
                      <Award className="w-3 h-3" aria-hidden="true" />
                    )}
                    {item.category === "TRANSFER" && (
                      <Users className="w-3 h-3" aria-hidden="true" />
                    )}
                    {item.category === "BULLETIN" && (
                      <BellRing className="w-3 h-3" aria-hidden="true" />
                    )}
                    {item.category === "TOURNAMENT" && (
                      <Newspaper className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{item.categoryLabel}</span>
                  </span>

                  <span className="px-2 py-0.5 rounded-full bg-black/40 border border-white/10 text-zinc-300 text-[11px] font-semibold">
                    {item.ageGroupTag}
                  </span>
                </div>

                <span className="text-[11px] text-zinc-500 shrink-0">
                  {item.publishedAt}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  setExpandedNewsId(isExpanded ? null : item.id)
                }
                className="text-left w-full group"
              >
                <h2 className="text-sm font-bold text-white group-hover:text-sky-300 leading-snug transition-colors">
                  {item.title}
                </h2>
              </button>

              <p className="text-xs text-zinc-300 leading-relaxed">
                {isExpanded ? item.fullText : item.summary}
              </p>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.relatedClubKeywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => handleOpenClubByKeyword(kw)}
                      className="inline-flex items-center gap-1 rounded-full bg-black/40 hover:bg-[#0D2B6B] border border-white/15 px-2 py-0.5 text-[11px] font-semibold text-zinc-200 transition-colors"
                    >
                      <img
                        src={resolveTeamLogo(kw)}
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
                        className="w-3.5 h-3.5 rounded-full object-contain bg-white/90"
                      />
                      <span>{kw}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <ShareTriggerButton
                    variant="ghost"
                    label="Paylaş"
                    ariaLabel={`${item.title} haberini paylaş`}
                    onClick={() => openShare(buildNewsSharePayload(item))}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedNewsId(isExpanded ? null : item.id)
                    }
                    className="text-[12px] font-extrabold text-sky-300 hover:text-white hover:underline"
                  >
                    {isExpanded ? "Kısalt" : "Devamını Oku ›"}
                  </button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Hızlı Fikstür Kısayolu */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={() => setBottomTab("FIXTURE")}
        className="w-full ksk-card rounded-2xl p-4 flex items-center justify-between hover:border-white/25 transition-colors"
      >
        <div className="flex items-center gap-3 text-left">
          <div className="w-10 h-10 rounded-xl bg-[#0D2B6B] border border-white/15 text-white flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="text-xs font-bold text-white block">
              Kasımpaşa SK Haftalık Maç Programı
            </span>
            <span className="text-[12px] text-zinc-400 block">
              U13–U19 fikstür, saha ve maç sonuçlarını görüntüleyin
            </span>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-zinc-400" aria-hidden="true" />
      </motion.button>
    </section>
  );
}
