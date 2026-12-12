import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { RotateCcw, Trash2 } from "lucide-react";
import { BottomNav } from "./components/BottomNav";
import { FixtureTabView } from "./components/FixtureTabView";
import { HeaderBar } from "./components/HeaderBar";
import { HomeFeedView } from "./components/HomeFeedView";
import { MatchDetailDrawer } from "./components/MatchDetailDrawer";
import { SearchView } from "./components/SearchView";
import { ShareSheetModal } from "./components/ShareSheetModal";
import { SplashScreen } from "./components/SplashScreen";
import { TeamCard } from "./components/TeamCard";
import { TeamDetailView } from "./components/TeamDetailView";
import { buildTeamCardData } from "./lib/selectors";
import { useAppStore } from "./store/useAppStore";
import type { Match } from "./types/gencsaha";

const SPLASH_SHOWN_KEY = "gencsaha:splash_shown:v1";

function hasSeenSplashInSession(): boolean {
  try {
    return sessionStorage.getItem(SPLASH_SHOWN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSplashSeenInSession(): void {
  try {
    sessionStorage.setItem(SPLASH_SHOWN_KEY, "1");
  } catch {
    // ignore
  }
}

export default function App() {
  const snapshot = useAppStore((s) => s.snapshot);
  const loading = useAppStore((s) => s.loading);
  const error = useAppStore((s) => s.error);
  const bottomTab = useAppStore((s) => s.bottomTab);
  const favoriteKeys = useAppStore((s) => s.favoriteKeys);
  const selectedTeamRef = useAppStore((s) => s.selectedTeamRef);

  const loadSnapshot = useAppStore((s) => s.loadSnapshot);
  const setBottomTab = useAppStore((s) => s.setBottomTab);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const resetKasimpasaFavorites = useAppStore((s) => s.resetKasimpasaFavorites);
  const clearFavorites = useAppStore((s) => s.clearFavorites);
  const openTeamDetail = useAppStore((s) => s.openTeamDetail);
  const closeTeamDetail = useAppStore((s) => s.closeTeamDetail);

  const [showSplash, setShowSplash] = useState(() => !hasSeenSplashInSession());
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  useEffect(() => {
    if (!showSplash) {
      markSplashSeenInSession();
      return;
    }
    if (!snapshot) return;
    const timer = window.setTimeout(() => {
      markSplashSeenInSession();
      setShowSplash(false);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [snapshot, showSplash]);

  const favoriteCards = useMemo(() => {
    if (!snapshot) return [];
    return favoriteKeys
      .map((key) => {
        const [teamId, groupId] = key.split("::");
        if (!teamId || !groupId) return null;
        return buildTeamCardData(snapshot, teamId, groupId);
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.group.sort_order - b.group.sort_order);
  }, [snapshot, favoriteKeys]);

  const activeViewKey = selectedTeamRef
    ? `detail-${selectedTeamRef.teamId}-${selectedTeamRef.groupId ?? ""}`
    : bottomTab;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [activeViewKey]);

  if (showSplash) {
    return (
      <MotionConfig reducedMotion="user">
        <SplashScreen
          syncing={loading && !snapshot}
          matchCount={snapshot?.stats.kasimpasa_matches}
          season={snapshot?.season}
          onEnter={() => setShowSplash(false)}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="max-w-md mx-auto min-h-screen bg-[#011640] relative pb-24 text-white shadow-2xl">
        <HeaderBar snapshot={snapshot} />

        <main className="px-4 pt-3.5 space-y-4">
          {loading && !snapshot && (
            <div className="rounded-2xl bg-[#062052] border border-white/10 p-6 text-center text-xs text-sky-200">
              TFF Gelişim Ligleri verisi yükleniyor…
            </div>
          )}

          {error && !snapshot && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-950/60 border border-rose-500/40 p-4 text-xs text-rose-200 space-y-3"
            >
              <p className="font-bold text-sm">Veri yüklenemedi</p>
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void loadSnapshot({ forceRevalidate: true })}
                className="rounded-xl bg-white text-[#012169] px-4 py-2 text-xs font-extrabold"
              >
                Tekrar Dene
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeViewKey}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              {snapshot && selectedTeamRef && (
                <TeamDetailView
                  snapshot={snapshot}
                  teamId={selectedTeamRef.teamId}
                  initialGroupId={selectedTeamRef.groupId}
                  initialSubTab={selectedTeamRef.initialSubTab}
                  highlightMatchId={selectedTeamRef.highlightMatchId}
                  onBack={closeTeamDetail}
                  onSelectMatch={setSelectedMatch}
                />
              )}

              {snapshot && !selectedTeamRef && bottomTab === "HOME" && (
                <HomeFeedView
                  snapshot={snapshot}
                  onSelectMatch={setSelectedMatch}
                />
              )}

              {snapshot && !selectedTeamRef && bottomTab === "FAVORITES" && (
                <section aria-label="Favori Takımlarım" className="space-y-4">
                  {favoriteCards.length === 0 ? (
                    <div className="rounded-2xl bg-[#062052] border border-white/10 p-6 text-center text-xs text-slate-300 space-y-3">
                      <p>
                        Henüz favori takım seçilmedi. Kasımpaşa SK altyapı
                        takımlarını tek tıkla geri yükleyebilir veya Arama
                        sekmesinden istediğin takımı ⭐ ile ekleyebilirsin.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={resetKasimpasaFavorites}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white text-[#012169] px-4 py-2.5 text-xs font-extrabold"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Kasımpaşa U13–U19 Yükle
                        </button>
                        <button
                          type="button"
                          onClick={() => setBottomTab("SEARCH")}
                          className="inline-flex items-center rounded-xl bg-white/10 border border-white/15 text-white px-4 py-2.5 text-xs font-bold"
                        >
                          Takım Ara
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {favoriteCards.map((card) => (
                        <TeamCard
                          key={`${card.team.id}::${card.group.id}`}
                          data={card}
                          isFavorite={true}
                          onToggleFavorite={toggleFavorite}
                          onOpenDetail={openTeamDetail}
                          onSelectMatch={setSelectedMatch}
                        />
                      ))}

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={resetKasimpasaFavorites}
                          className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sky-200 py-2.5 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 min-h-[42px]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          Kasımpaşa Tümü
                        </button>
                        <button
                          type="button"
                          onClick={clearFavorites}
                          className="rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white py-2.5 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 min-h-[42px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Temizle
                        </button>
                      </div>
                    </>
                  )}
                </section>
              )}

              {snapshot && !selectedTeamRef && bottomTab === "SEARCH" && (
                <SearchView snapshot={snapshot} />
              )}

              {snapshot && !selectedTeamRef && bottomTab === "FIXTURE" && (
                <FixtureTabView
                  snapshot={snapshot}
                  onSelectMatch={setSelectedMatch}
                />
              )}
            </motion.div>
          </AnimatePresence>

          <footer className="pt-4 pb-2 text-center border-t border-white/10 space-y-1">
            <p className="text-[11px] font-semibold text-slate-400">
              GençSaha • Kasımpaşa SK Altyapı Takip
            </p>
            <p className="text-[10px] text-slate-500">
              Veri kaynağı: TFF Resmi Gelişim Ligleri (tff.org)
            </p>
          </footer>
        </main>

        <BottomNav activeTab={bottomTab} onSelect={setBottomTab} />
        <MatchDetailDrawer
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
        />
        <ShareSheetModal />
      </div>
    </MotionConfig>
  );
}
