import { motion } from "framer-motion";
import { Calendar, Home, Search, Star } from "lucide-react";
import type { BottomNavTab } from "../types/gencsaha";

interface BottomNavProps {
  activeTab: BottomNavTab;
  onSelect: (tab: BottomNavTab) => void;
}

const NAV_ITEMS: { id: BottomNavTab; label: string; Icon: typeof Home }[] = [
  { id: "HOME", label: "Ana Sayfa", Icon: Home },
  { id: "FAVORITES", label: "Favoriler", Icon: Star },
  { id: "SEARCH", label: "Arama", Icon: Search },
  { id: "FIXTURE", label: "Fikstür", Icon: Calendar },
];

export function BottomNav({ activeTab, onSelect }: BottomNavProps) {
  return (
    <nav
      aria-label="Alt navigasyon"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-[#011640]/95 backdrop-blur-md border-t border-white/15 flex justify-around py-1.5 z-30"
    >
      {NAV_ITEMS.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        return (
          <motion.button
            key={id}
            type="button"
            whileTap={{ scale: 0.94 }}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onSelect(id)}
            className={`relative flex flex-col items-center justify-center gap-0.5 px-3 min-h-[46px] text-[11px] transition-colors ${
              isActive
                ? "text-white font-extrabold"
                : "text-slate-400 hover:text-sky-200 font-medium"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="bottom-nav-indicator"
                transition={{ type: "spring", stiffness: 520, damping: 36 }}
                className="absolute top-0 w-8 h-[3px] rounded-full bg-sky-400"
                aria-hidden="true"
              />
            )}
            <Icon
              className={`w-5 h-5 ${isActive ? "text-sky-400" : ""}`}
              aria-hidden="true"
            />
            <span>{label}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}
