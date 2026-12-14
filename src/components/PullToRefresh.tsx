import { useEffect, useRef, useState } from "react";
import { Check, RefreshCw } from "lucide-react";

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  snapshotGeneratedAt?: string | null;
}

function formatSyncTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PULL_THRESHOLD = 38;
const MAX_PULL = 72;

async function hasNewAppVersion(): Promise<boolean> {
  try {
    const currentScript = document
      .querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]')
      ?.getAttribute("src");
    if (!currentScript) return false;

    const resp = await fetch("/index.html", {
      cache: "no-cache",
    });
    if (!resp.ok) return false;
    const html = await resp.text();
    const match = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/i);
    const latestScript = match?.[1];
    return Boolean(latestScript && latestScript !== currentScript);
  } catch {
    return false;
  }
}

function getScrollTop(): number {
  return Math.max(
    window.scrollY || 0,
    document.documentElement.scrollTop || 0,
    document.body.scrollTop || 0
  );
}

export function PullToRefresh({
  onRefresh,
  snapshotGeneratedAt,
}: PullToRefreshProps) {
  const [pullDistance, setPullDistance] = useState(0);
  const [status, setStatus] = useState<"idle" | "refreshing" | "done">("idle");

  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const pullDistanceRef = useRef(0);
  const busyRef = useRef(false);
  const doneTimerRef = useRef<number | null>(null);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  useEffect(() => {
    const resetPull = () => {
      startYRef.current = null;
      startXRef.current = null;
      pullingRef.current = false;
      pullDistanceRef.current = 0;
      setPullDistance(0);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (busyRef.current) return;
      if (e.touches.length !== 1) return;
      if (getScrollTop() > 5) return;
      if (document.querySelector("dialog[open]")) return;

      startYRef.current = e.touches[0].clientY;
      startXRef.current = e.touches[0].clientX;
      pullingRef.current = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (busyRef.current) return;
      if (startYRef.current === null || startXRef.current === null) return;
      if (e.touches.length !== 1) {
        resetPull();
        return;
      }

      const dy = e.touches[0].clientY - startYRef.current;
      const dx = e.touches[0].clientX - startXRef.current;

      if (!pullingRef.current) {
        if (dy <= 6) {
          if (dy < -8) resetPull();
          return;
        }
        if (Math.abs(dx) > dy * 1.1) {
          resetPull();
          return;
        }
        if (getScrollTop() > 5) {
          resetPull();
          return;
        }
        pullingRef.current = true;
      }

      const damped = Math.min(MAX_PULL, Math.max(0, (dy - 6) * 0.55));
      pullDistanceRef.current = damped;
      setPullDistance(damped);
    };

    const handleTouchEnd = () => {
      if (!pullingRef.current) {
        startYRef.current = null;
        startXRef.current = null;
        return;
      }

      const dist = pullDistanceRef.current;
      startYRef.current = null;
      startXRef.current = null;
      pullingRef.current = false;

      if (dist >= PULL_THRESHOLD && !busyRef.current) {
        busyRef.current = true;
        if (doneTimerRef.current !== null) {
          window.clearTimeout(doneTimerRef.current);
          doneTimerRef.current = null;
        }
        setStatus("refreshing");
        setPullDistance(40);

        const startedAt = Date.now();
        void (async () => {
          try {
            const [needsReload] = await Promise.all([
              hasNewAppVersion(),
              onRefreshRef.current(),
            ]);
            if (needsReload) {
              window.location.reload();
              return;
            }
          } finally {
            const elapsed = Date.now() - startedAt;
            const minSpinMs = Math.max(0, 400 - elapsed);
            window.setTimeout(() => {
              setStatus("done");
              setPullDistance(36);
              doneTimerRef.current = window.setTimeout(() => {
                busyRef.current = false;
                setStatus("idle");
                pullDistanceRef.current = 0;
                setPullDistance(0);
              }, 850);
            }, minSpinMs);
          }
        })();
      } else {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", resetPull, { passive: true });

    return () => {
      if (doneTimerRef.current !== null) {
        window.clearTimeout(doneTimerRef.current);
      }
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", resetPull);
    };
  }, []);

  const visible = status !== "idle" || pullDistance > 4;
  const ready = pullDistance >= PULL_THRESHOLD;

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center transition-transform duration-150"
      style={{
        transform: `translateY(${Math.min(20, Math.max(0, pullDistance - 18))}px)`,
      }}
    >
      <div
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-lg border ${
          status === "done"
            ? "bg-emerald-600 text-white border-emerald-500"
            : status === "refreshing" || ready
              ? "bg-[#0D2B6B] text-white border-white/25"
              : "bg-[#222224] text-white border-white/15"
        }`}
      >
        {status === "done" ? (
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <RefreshCw
            className={`w-3.5 h-3.5 ${status === "refreshing" ? "animate-spin" : ""}`}
            style={
              status !== "refreshing"
                ? { transform: `rotate(${Math.min(180, pullDistance * 4)}deg)` }
                : undefined
            }
            aria-hidden="true"
          />
        )}
        <span>
          {status === "done"
            ? (() => {
                const syncTime = formatSyncTime(snapshotGeneratedAt);
                return syncTime ? `Güncellendi (${syncTime})` : "Güncellendi";
              })()
            : status === "refreshing"
              ? "Veriler güncelleniyor..."
              : ready
                ? "Yenilemek için bırakın"
                : "Yenilemek için çekin"}
        </span>
      </div>
    </div>
  );
}
