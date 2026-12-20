import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import {
  getCachedVisitCount,
  trackAndFetchVisitCount,
} from "../lib/firebase";

export function VisitCounterBadge() {
  const [count, setCount] = useState<number | null>(() => getCachedVisitCount());

  useEffect(() => {
    let active = true;
    void trackAndFetchVisitCount().then((value) => {
      if (active && value !== null) {
        setCount(value);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (count === null) return null;

  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 tabular-nums"
      title="Toplam ziyaret sayısı"
      aria-label={`Toplam ${count.toLocaleString("tr-TR")} ziyaret`}
    >
      <Eye className="w-3 h-3 text-zinc-400 shrink-0" aria-hidden="true" />
      <span>{count.toLocaleString("tr-TR")} ziyaret</span>
    </span>
  );
}
