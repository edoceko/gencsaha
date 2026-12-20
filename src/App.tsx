import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { MessageSquarePlus, RotateCcw, Trash2 } from "lucide-react";
import { BottomNav } from "./components/BottomNav";
import { FeedbackModal } from "./components/FeedbackModal";
import { FixtureTabView } from "./components/FixtureTabView";
import { HeaderBar } from "./components/HeaderBar";
import { HomeFeedView } from "./components/HomeFeedView";
import { PullToRefresh } from "./components/PullToRefresh";
import { SearchView } from "./components/SearchView";
import { ShareSheetModal } from "./components/ShareSheetModal";
import { SplashScreen } from "./components/SplashScreen";
import { TeamCard } from "./components/TeamCard";
import { TeamDetailView } from "./components/TeamDetailView";
import { VisitCounterBadge } from "./components/VisitCounterBadge";
import { buildTeamCardData } from "./lib/selectors";
import { useAppStore } from "./store/useAppStore";

const SPLASH_SHOWN_KEY = "gencsaha:splash_shown:v3";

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
    // Ignore storage errors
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
  const initHistoryNavigation = useAppStore((s) => s.initHistoryNavigation);
  const syncFromHistoryState = useAppStore((s) => s.syncFromHistoryState);

  const [showSplash, setShowSplash] = useState(() => !hasSeenSplashInSession());
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  useEffect(() => {
    initHistoryNavigation();
    const handlePopState = (event: PopStateEvent) => {
      syncFromHistoryState(event.state);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [initHistoryNavigation, syncFromHistoryState]);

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
    }, 2400);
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
      .sort((a, b) => (a.group.sort_order ?? 99) - (b.group.sort_order ?? 99));
  }, [snapshot, favoriteKeys]);

  const activeViewKey = selectedTeamRef
    ? `detail-${selectedTeamRef.teamId}`
    : bottomTab;

  const feedbackScreenContext = useMemo(() => {
    if (selectedTeamRef) {
      const teamName =
        snapshot?.teams.find((t) => t.id === selectedTeamRef.teamId)?.name ??
        selectedTeamRef.teamId;
      const sub = selectedTeamRef.initialSubTab ?? "OVERVIEW";
      return `Takım Detayı: ${teamName} (${sub})`;
    }
    const labels: Record<typeof bottomTab, string> = {
      HOME: "Ana Sayfa",
      FAVORITES: "Favoriler",
      SEARCH: "Arama",
      FIXTURE: "Fikstür",
    };
    return labels[bottomTab];
  }, [bottomTab, selectedTeamRef, snapshot]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [activeViewKey]);

  if (showSplash) {
    return (
      <MotionConfig reducedMotion="user">
        <SplashScreen
          syncing={loading && !snapshot}
          matchCount={snapshot?.matches.length}
          season={snapshot?.season}
          onEnter={() => setShowSplash(false)}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="max-w-md mx-auto min-h-screen bg-[#000000] relative pb-24 text-white">
        <HeaderBar snapshot={snapshot} />
        <PullToRefresh
          onRefresh={() => loadSnapshot({ forceRevalidate: true })}
          snapshotGeneratedAt={snapshot?.generated_at}
        />

        <main className="px-4 pt-3 space-y-4">
          {loading && !snapshot && (
            <div className="ksk-card rounded-2xl p-6 text-center text-sm text-zinc-400">
              Canlı TFF Kasımpaşa verisi yükleniyor…
            </div>
          )}

          {error && !snapshot && (
            <div
              role="alert"
              className="bg-red-950/60 border border-red-500/40 rounded-2xl p-4 text-sm text-red-200"
            >
              <p className="font-semibold mb-2">Veri yüklenemedi</p>
              <p className="text-xs mb-3">{error}</p>
              <button
                type="button"
                onClick={() => void loadSnapshot({ forceRevalidate: true })}
                className="rounded-lg bg-white text-black px-3 py-2 text-xs font-extrabold"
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
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              {snapshot && selectedTeamRef && (
                <TeamDetailView
                  snapshot={snapshot}
                  teamId={selectedTeamRef.teamId}
                  initialGroupId={selectedTeamRef.groupId}
                  initialSubTab={selectedTeamRef.initialSubTab}
                  highlightMatchId={selectedTeamRef.highlightMatchId}
                  onBack={closeTeamDetail}
                />
              )}

              {snapshot && !selectedTeamRef && bottomTab === "HOME" && (
                <HomeFeedView snapshot={snapshot} />
              )}

              {snapshot && !selectedTeamRef && bottomTab === "FAVORITES" && (
                <section aria-label="Favori Takımlarım" className="space-y-4">
                  {favoriteCards.length === 0 ? (
                    <div className="ksk-card rounded-2xl p-6 text-center text-sm text-zinc-300 space-y-3">
                      <p>
                        Henüz favori takım seçilmedi. Kasımpaşa SK U13–U19
                        takımlarını tek tıkla geri yükleyebilir veya Arama
                        sekmesinden ⭐ ile ekleyebilirsiniz.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={resetKasimpasaFavorites}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-black px-4 py-2.5 text-xs font-extrabold hover:bg-zinc-200 min-h-[40px]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Kasımpaşa U13–U19 Yükle</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBottomTab("SEARCH")}
                          className="inline-flex items-center justify-center rounded-xl bg-[#0D2B6B] text-white border border-white/15 px-4 py-2.5 text-xs font-bold hover:bg-[#1B4DB8] min-h-[40px]"
                        >
                          Kulüp Ara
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
                        />
                      ))}

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={resetKasimpasaFavorites}
                          className="rounded-xl bg-[#0D2B6B] hover:bg-[#1B4DB8] border border-white/15 text-white py-3 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 min-h-[44px]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Kasımpaşa Tümü</span>
                        </button>
                        <button
                          type="button"
                          onClick={clearFavorites}
                          className="rounded-xl bg-[#D61F26] hover:bg-red-700 text-white py-3 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 min-h-[44px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Favorileri Sıfırla</span>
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
                <FixtureTabView snapshot={snapshot} />
              )}
            </motion.div>
          </AnimatePresence>

          <footer className="pt-4 pb-2 text-center border-t border-white/10 space-y-2.5">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0D2B6B]/70 hover:bg-[#0D2B6B] border border-sky-400/35 px-4 py-2 text-xs font-bold text-sky-100 transition-colors min-h-[38px]"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
              <span>Öneri / Hata Bildir</span>
            </button>
            <div className="space-y-0.5">
              <p className="text-[12px] font-medium text-zinc-400">
                Genç Saha • Kasımpaşa SK Altyapı • EdoDzeko
              </p>
              <p className="text-[11px] text-zinc-500">
                Veri kaynağı: TFF Resmi Gelişim Ligleri (tff.org)
              </p>
              <div className="pt-1 flex justify-center">
                <VisitCounterBadge />
              </div>
            </div>
          </footer>
        </main>

        <BottomNav activeTab={bottomTab} onSelect={setBottomTab} />
        <ShareSheetModal />
        <FeedbackModal
          open={feedbackOpen}
          screenContext={feedbackScreenContext}
          onClose={() => setFeedbackOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
