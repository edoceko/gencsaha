import { useMemo, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Bell, ChevronRight, MessageSquarePlus, X } from "lucide-react";
import {
  formatFriendlyGroupTitle,
  formatMatchDateTime,
  isAwaitingResultMatch,
  isWithdrawnMatch,
} from "../lib/selectors";
import { useAppStore } from "../store/useAppStore";
import {
  APP_ICON_LOGO,
  KASIMPASA_CREST,
  type DatasetSnapshot,
} from "../types/gencsaha";

interface HeaderBarProps {
  snapshot: DatasetSnapshot | null;
  onOpenFeedback: () => void;
}

export function HeaderBar({ snapshot, onOpenFeedback }: HeaderBarProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [hidden, setHidden] = useState(false);
  const hiddenRef = useRef(false);
  const anchorYRef = useRef(0);
  const { scrollY } = useScroll();
  const favoriteKeys = useAppStore((s) => s.favoriteKeys);
  const notificationsRead = useAppStore((s) => s.notificationsRead);
  const markNotificationsRead = useAppStore((s) => s.markNotificationsRead);
  const setBottomTab = useAppStore((s) => s.setBottomTab);
  const openTeamDetail = useAppStore((s) => s.openTeamDetail);

  useMotionValueEvent(scrollY, "change", (latest) => {
    if (latest <= 64) {
      anchorYRef.current = latest;
      if (hiddenRef.current) {
        hiddenRef.current = false;
        setHidden(false);
      }
      return;
    }

    if (!hiddenRef.current) {
      if (latest < anchorYRef.current) {
        anchorYRef.current = latest;
      } else if (latest - anchorYRef.current > 12 && latest > 80) {
        hiddenRef.current = true;
        anchorYRef.current = latest;
        setHidden(true);
      }
    } else {
      if (latest > anchorYRef.current) {
        anchorYRef.current = latest;
      } else if (anchorYRef.current - latest > 10) {
        hiddenRef.current = false;
        anchorYRef.current = latest;
        setHidden(false);
      }
    }
  });

  const upcomingMatches = useMemo(() => {
    if (!snapshot) return [];
    const favSet = new Set(favoriteKeys);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const minTs = startOfToday.getTime();

    const scheduled = snapshot.matches
      .filter((m) => {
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
      })
      .sort(
        (a, b) =>
          Date.parse(a.scheduled_at as string) -
          Date.parse(b.scheduled_at as string)
      );

    const kskMatches = scheduled.filter(
      (m) =>
        m.is_kasimpasa_match ||
        favSet.has(`${m.home_team_id}::${m.group_id}`) ||
        favSet.has(`${m.away_team_id}::${m.group_id}`)
    );

    return (kskMatches.length > 0 ? kskMatches : scheduled).slice(0, 6);
  }, [snapshot, favoriteKeys]);

  const showUnreadDot = upcomingMatches.length > 0 && !notificationsRead;

  const handleOpenNotifications = () => {
    markNotificationsRead();
    dialogRef.current?.showModal();
  };

  return (
    <>
      <motion.header
        variants={{
          visible: { y: "0%" },
          hidden: { y: "-100%" },
        }}
        animate={hidden ? "hidden" : "visible"}
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className="sticky top-0 z-10 bg-[#121212]/95 backdrop-blur border-b border-white/10 px-4 py-2.5 flex items-center justify-between gap-2"
      >
        {/* Sol Taraf: Kasımpaşa SK Arması + GENCSAHA Wordmark */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setBottomTab("HOME")}
          aria-label="Genç Saha Kasımpaşa SK Ana Sayfa"
          className="flex items-center gap-2.5 group focus:outline-none shrink-0 text-left"
        >
          <img
            src={KASIMPASA_CREST}
            onError={(e) => {
              if (
                e.currentTarget.src !==
                window.location.origin + APP_ICON_LOGO
              ) {
                e.currentTarget.src = APP_ICON_LOGO;
              }
            }}
            alt="Kasımpaşa SK Arması"
            className="w-10 h-10 object-contain shrink-0 drop-shadow"
          />

          <div className="flex flex-col leading-none">
            <span className="font-brand text-[17px] font-extrabold tracking-[0.09em] text-white">
              GENCSAHA
            </span>
            <span className="text-[10px] font-bold tracking-[0.14em] text-zinc-400 uppercase mt-0.5">
              Kasımpaşa SK Altyapı
            </span>
          </div>
        </motion.button>

        {/* Sağ Taraf: Kompakt Öneri + Bildirim Zili */}
        <div className="flex items-center gap-1 shrink-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpenFeedback}
            aria-label="Öneri veya hata bildir"
            title="Öneri / Hata Bildir"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0D2B6B]/75 hover:bg-[#0D2B6B] border border-sky-400/35 px-2.5 min-w-[38px] min-h-[38px] text-[12px] font-bold text-sky-100 transition-colors shrink-0"
          >
            <MessageSquarePlus
              className="w-4 h-4 text-sky-300 shrink-0"
              aria-hidden="true"
            />
            <span className="hidden min-[375px]:inline">Öneri</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            onClick={handleOpenNotifications}
            aria-label="Bildirimler ve yaklaşan Kasımpaşa maçları"
            className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-white/10 text-white transition-colors shrink-0"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            {showUnreadDot && (
              <span
                className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#D61F26] ring-2 ring-[#121212]"
                aria-hidden="true"
              />
            )}
          </motion.button>
        </div>
      </motion.header>

      <dialog
        ref={dialogRef}
        aria-labelledby="notifications-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-[#1C1C1E] text-white border border-white/10 p-0 shadow-2xl backdrop:bg-black/75"
      >
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h2
            id="notifications-title"
            className="text-sm font-bold text-white"
          >
            Kasımpaşa Yaklaşan Maçlar
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Bildirim penceresini kapat"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full hover:bg-white/10 text-zinc-400"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-4 space-y-3 max-h-80 overflow-y-auto">
          {upcomingMatches.length === 0 ? (
            <p className="text-xs text-zinc-400">
              Planlanmış yaklaşan karşılaşma bulunamadı.
            </p>
          ) : (
            upcomingMatches.map((m) => {
              const homeFav = favoriteKeys.includes(
                `${m.home_team_id}::${m.group_id}`
              );
              const awayFav = favoriteKeys.includes(
                `${m.away_team_id}::${m.group_id}`
              );
              const targetTeamId =
                awayFav && !homeFav ? m.away_team_id : m.home_team_id;

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    dialogRef.current?.close();
                    openTeamDetail(targetTeamId, m.group_id, {
                      initialSubTab: "MATCHES",
                      highlightMatchId: m.id,
                    });
                  }}
                  className="w-full text-left rounded-xl bg-[#262629] hover:bg-[#0D2B6B]/40 active:scale-[0.99] p-3 border border-white/10 hover:border-white/25 transition-all flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-sky-300 truncate">
                        {formatFriendlyGroupTitle(m.category_name, m.group_name)}
                      </span>
                      <span className="text-[12px] text-zinc-400 shrink-0">
                        {formatMatchDateTime(m.scheduled_at)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-white mt-1">
                      {m.home_team_name} - {m.away_team_name}
                    </p>
                    {m.venue_name && (
                      <p className="text-[12px] text-zinc-400 mt-0.5 truncate">
                        {m.venue_name}
                      </p>
                    )}
                  </div>
                  <ChevronRight
                    className="w-4 h-4 text-zinc-500 shrink-0"
                    aria-hidden="true"
                  />
                </button>
              );
            })
          )}
        </div>
      </dialog>
    </>
  );
}
