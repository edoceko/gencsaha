import { motion } from "framer-motion";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { APP_LOGO_PATH } from "../types/gencsaha";

interface SplashScreenProps {
  syncing: boolean;
  matchCount?: number;
  season?: string;
  onEnter: () => void;
}

export function SplashScreen({
  syncing,
  matchCount,
  season,
  onEnter,
}: SplashScreenProps) {
  return (
    <div className="max-w-md mx-auto min-h-screen bg-gradient-to-b from-[#011640] via-[#012169] to-[#011640] text-white flex flex-col items-center justify-between px-6 py-10 text-center select-none">
      <div className="pt-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-sky-400/35 px-3.5 py-1 text-[11px] font-bold tracking-wider uppercase text-sky-200">
          Kasımpaşa SK Altyapı • {season || "2026-2027"}
        </span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="flex flex-col items-center my-auto space-y-5"
      >
        <div className="relative">
          <div
            className="absolute -inset-4 rounded-full bg-gradient-to-tr from-sky-400/35 via-[#1D63DC]/30 to-white/10 blur-2xl"
            aria-hidden="true"
          />
          <img
            src={APP_LOGO_PATH}
            alt="GENÇSAHA Futbol Logosu"
            className="relative w-40 h-40 rounded-3xl object-cover shadow-2xl border border-sky-300/40"
          />
        </div>

        <div className="space-y-1.5">
          <h1 className="font-brand text-3xl font-black tracking-[0.08em] text-white">
            GENÇSAHA
          </h1>
          <p className="text-sm font-bold text-sky-300 tracking-wide">
            Kasımpaşa SK Gelişim Ligleri Veli Portalı
          </p>
          <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
            U13, U14, U15, U16, U17 ve U19 PAF Ligi canlı fikstür, puan durumu,
            ilk 11 kadrolar ve maç detayları
          </p>
        </div>

        <div className="pt-2">
          {syncing ? (
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs text-sky-100">
              <RefreshCw
                className="w-3.5 h-3.5 animate-spin text-sky-300"
                aria-hidden="true"
              />
              <span>TFF Gelişim Ligleri yükleniyor…</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  TFF verileri hazır
                  {matchCount ? ` (${matchCount} Kasımpaşa maçı)` : ""}
                </span>
              </div>
              <div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onEnter}
                  className="rounded-xl bg-white hover:bg-sky-100 text-[#012169] font-brand font-extrabold text-xs tracking-wider uppercase px-7 py-3 shadow-lg transition-colors min-h-[44px]"
                >
                  Uygulamaya Gir
                </motion.button>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      <footer className="pt-4 border-t border-white/10 w-full">
        <p className="text-[11px] font-semibold text-slate-400 tracking-wider uppercase">
          GençSaha • TFF Resmi Veri Takip
        </p>
      </footer>
    </div>
  );
}
