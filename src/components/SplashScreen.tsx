import { motion } from "framer-motion";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { KASIMPASA_CREST } from "../types/gencsaha";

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
    <div className="max-w-md mx-auto min-h-screen bg-[#000000] text-white flex flex-col items-center justify-between px-6 py-10 text-center select-none">
      <div className="pt-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#222224] border border-white/15 px-3.5 py-1 text-[12px] font-semibold text-zinc-200">
          Kasımpaşa SK Altyapı • {season || "2026-2027"}
        </span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex flex-col items-center my-auto space-y-5"
      >
        <div className="relative">
          <div
            className="absolute -inset-6 rounded-full bg-gradient-to-tr from-[#0D2B6B]/60 via-[#1B4DB8]/25 to-[#D61F26]/20 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative w-40 h-40 rounded-3xl ksk-card flex items-center justify-center p-4 shadow-2xl">
            <img
              src={KASIMPASA_CREST}
              alt="Kasımpaşa SK Resmi Arması"
              className="w-32 h-32 object-contain drop-shadow-xl"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-brand text-3xl font-extrabold tracking-[0.08em] text-white">
            GENCSAHA
          </h1>
          <p className="text-sm font-bold text-sky-300 tracking-wide">
            Kasımpaşa SK Altyapı Takip
          </p>
          <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
            U13, U14, U15, U16, U17 Gelişim Ligleri ve U19 PAF Ligi canlı
            fikstür, puan durumu ve maç sonuçları
          </p>
        </div>

        <div className="pt-2">
          {syncing ? (
            <div className="inline-flex items-center gap-2 rounded-full bg-[#222224] border border-white/10 px-4 py-2 text-xs text-zinc-200">
              <RefreshCw
                className="w-3.5 h-3.5 animate-spin text-sky-400"
                aria-hidden="true"
              />
              <span>TFF Kasımpaşa verileri güncelleniyor…</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0D2B6B]/50 border border-sky-400/30 px-3.5 py-1.5 text-xs font-semibold text-sky-200">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  TFF verileri hazır
                  {matchCount ? ` (${matchCount} maç)` : ""}
                </span>
              </div>
              <div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onEnter}
                  className="rounded-xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs px-7 py-3 shadow-lg transition-colors min-h-[44px]"
                >
                  Uygulamaya Gir
                </motion.button>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      <footer className="pt-4 border-t border-white/10 w-full">
        <p className="text-[12px] font-medium text-zinc-500 tracking-wide">
          Genç Saha • Kasımpaşa SK Altyapı • EdoDzeko
        </p>
      </footer>
    </div>
  );
}
