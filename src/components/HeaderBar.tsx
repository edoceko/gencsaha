import { useMemo, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Bell, Calendar, ChevronRight, RefreshCw, X } from "lucide-react";
import { formatMatchDateTime } from "../lib/selectors";
import { useAppStore } from "../store/useAppStore";
import { APP_HEADER_LOGO_PATH, type DatasetSnapshot } from "../types/gencsaha";

interface HeaderBarProps {
  snapshot: DatasetSnapshot | null;
}

export function HeaderBar({ snapshot }: HeaderBarProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [hidden, setHidden] = useState(false);
  const { scrollY } = useScroll();

  const loading = useAppStore((s) => s.loading);
  const notificationsRead = useAppStore((s) => s.notificationsRead);
  const markNotificationsRead = useAppStore((s) => s.markNotificationsRead);
  const loadSnapshot = useAppStore((s) => s.loadSnapshot);
  const setBottomTab = useAppStore((s) => s.setBottomTab);
  const openTeamDetail = useAppStore((s) => s.openTeamDetail);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    if (latest > previous && latest > 80) {
      setHidden(true);
    } else if (latest < previous) {
      setHidden(false);
    }
  });

  const upcomingKasimpasa = useMemo(() => {
    if (!snapshot) return [];
    const nowTs = Date.now() - 2 * 60 * 60 * 1000;
    return snapshot.matches
      .filter(
        (m) =>
          m.is_kasimpasa_match &&
          m.status === "SCHEDULED" &&
          m.scheduled_at &&
          Date.parse(m.scheduled_at) >= nowTs
      )
      .sort((a, b) => Date.parse(a.scheduled_at!) - Date.parse(b.scheduled_at!))
      .slice(0, 6);
  }, [snapshot]);

  const showUnreadDot = upcomingKasimpasa.length > 0 && !notificationsRead;

  const handleOpenNotifications = () => {
    markNotificationsRead();
    dialogRef.current?.showModal();
  };

  return (
    <>
      <motion.header
        variants={{ visible: { y: "0%" }, hidden: { y: "-100%" } }}
        animate={hidden ? "hidden" : "visible"}
        transition={{ duration: 0.22, ease: "easeInOut" }}
        className="sticky top-0 z-20 bg-[#011640]/95 backdrop-blur-md border-b border-white/10 px-4 py-2.5 flex items-center justify-between gap-2"
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => setBottomTab("HOME")}
          aria-label="GençSaha Ana Sayfa"
          className="flex items-center gap-2.5 text-left shrink-0"
        >
          <img
            src={APP_HEADER_LOGO_PATH}
            alt="GENÇSAHA Logo"
            className="w-10 h-10 rounded-xl object-cover shadow-md ring-1 ring-sky-400/40 shrink-0"
          />
          <div className="flex flex-col leading-none">
            <span className="font-brand text-[16px] font-black tracking-[0.09em] text-white">
              GENÇSAHA
            </span>
            <span className="text-[10px] font-bold tracking-[0.13em] text-sky-300 uppercase mt-1">
              Kasımpaşa Altyapı
            </span>
          </div>
        </motion.button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void loadSnapshot({ forceRevalidate: true })}
            aria-label="Verileri Yenile"
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-sky-200 transition-colors"
          >
            <RefreshCw
              className={`w-4 h-4 ${loading ? "animate-spin text-sky-400" : ""}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={handleOpenNotifications}
            aria-label="Yaklaşan Kasımpaşa Maçları"
            className="relative w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white transition-colors"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            {showUnreadDot && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-sky-400 ring-2 ring-[#011640]" />
            )}
          </button>
        </div>
      </motion.header>

      <dialog
        ref={dialogRef}
        className="w-[calc(100%-2rem)] max-w-md m-auto rounded-2xl bg-[#062052] text-white border border-white/15 p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <h2 className="text-sm font-bold">Yaklaşan Kasımpaşa Maçları</h2>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Kapat"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 space-y-2 max-h-[65vh] overflow-y-auto">
          {upcomingKasimpasa.length === 0 ? (
            <p className="text-xs text-slate-300 text-center py-6">
              Yaklaşan Kasımpaşa maçı bulunamadı.
            </p>
          ) : (
            upcomingKasimpasa.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  const kpId = m.home_team_name.includes("Kasımpaşa")
                    ? m.home_team_id
                    : m.away_team_id;
                  dialogRef.current?.close();
                  openTeamDetail(kpId, m.group_id, {
                    initialSubTab: "MATCHES",
                    highlightMatchId: m.id,
                  });
                }}
                className="w-full text-left rounded-xl bg-[#011640]/80 hover:bg-[#0B2B6B] border border-white/10 p-3 flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                    {m.category_code} • {m.round_label}
                  </span>
                  <p className="text-xs font-bold text-white truncate mt-0.5">
                    {m.home_team_name} - {m.away_team_name}
                  </p>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {formatMatchDateTime(m.scheduled_at)}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-sky-300 shrink-0" />
              </button>
            ))
          )}
        </div>
      </dialog>
    </>
  );
}
