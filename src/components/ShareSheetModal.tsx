import { useEffect, useId, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  Share2,
  X,
} from "lucide-react";
import { getShareAppUrl } from "../lib/shareConfig";
import { useAppStore } from "../store/useAppStore";

function legacyCopyText(text: string): boolean {
  const field = Object.assign(document.createElement("textarea"), {
    value: text,
  });
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
  }
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ShareSheetModal() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const lastAnnouncementRef = useRef("");
  const titleId = useId();

  const activeShare = useAppStore((s) => s.activeShare);
  const closeShare = useAppStore((s) => s.closeShare);

  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [copiedState, setCopiedState] = useState<"idle" | "copied" | "failed">(
    "idle"
  );
  const [statusMessage, setStatusMessage] = useState("");

  const announceStatus = (msg: string) => {
    const next =
      msg === lastAnnouncementRef.current ? `${msg}\u00A0` : msg;
    lastAnnouncementRef.current = msg;
    setStatusMessage("");
    window.requestAnimationFrame(() => setStatusMessage(next));
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeShare) {
      if (!dialog.open) {
        dialog.showModal();
      }
      setCopiedState("idle");
      setStatusMessage("");
      setRendering(true);
      setCardBlob(null);

      let cancelled = false;
      void activeShare.renderCard().then((blob) => {
        if (cancelled) return;
        setCardBlob(blob);
        setRendering(false);
      });

      return () => {
        cancelled = true;
      };
    }

    if (dialog.open) {
      dialog.close();
    }
    setCardBlob(null);
    return undefined;
  }, [activeShare]);

  useEffect(() => {
    if (!cardBlob) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(cardBlob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [cardBlob]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return undefined;

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const insideContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!insideContent) {
        dialog.close();
      }
    };

    dialog.addEventListener("click", handleBackdropClick);
    return () => dialog.removeEventListener("click", handleBackdropClick);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const copyShareText = async (): Promise<boolean> => {
    if (!activeShare) return false;
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }

    let ok = false;
    try {
      await navigator.clipboard.writeText(activeShare.text);
      ok = true;
    } catch {
      ok = legacyCopyText(activeShare.text);
    }

    setCopiedState(ok ? "copied" : "failed");
    announceStatus(
      ok ? "Paylaşım metni kopyalandı" : "Metin kopyalanamadı"
    );
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedState("idle");
      setStatusMessage("");
    }, 2200);
    return ok;
  };

  const handleNativeShare = async () => {
    if (!activeShare) return;
    const shareUrl = getShareAppUrl();

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        if (cardBlob) {
          const file = new File([cardBlob], activeShare.filename, {
            type: "image/png",
          });
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: activeShare.title,
              text: activeShare.text,
            });
            return;
          }
        }

        await navigator.share({
          title: activeShare.title,
          text: activeShare.text,
          ...(shareUrl ? { url: shareUrl } : {}),
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    if (cardBlob) {
      triggerBlobDownload(cardBlob, activeShare.filename);
    }
    await copyShareText();
    announceStatus(
      cardBlob
        ? "Görsel indirildi ve metin kopyalandı"
        : "Paylaşım metni kopyalandı"
    );
  };

  const handleDownloadCard = () => {
    if (!activeShare || !cardBlob) return;
    triggerBlobDownload(cardBlob, activeShare.filename);
    announceStatus("Görsel kart cihazınıza indirildi");
  };

  const handleWhatsAppShare = () => {
    if (!activeShare) return;
    const url = `https://wa.me/?text=${encodeURIComponent(activeShare.text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={closeShare}
      className="m-auto w-[calc(100%-1.5rem)] max-w-sm rounded-3xl bg-[#1C1C1E] border border-white/15 p-0 shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-[2px] text-white"
    >
      {activeShare && (
        <div className="flex flex-col max-h-[90dvh]">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-sm font-extrabold text-white truncate"
              >
                Paylaş &amp; Kasımpaşa SK
              </h2>
              <p className="text-[12px] text-zinc-400 truncate">
                {activeShare.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Paylaşım penceresini kapat"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full hover:bg-white/10 text-zinc-400 shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="p-4 space-y-3 overflow-y-auto">
            <div className="rounded-2xl bg-black border border-white/10 overflow-hidden aspect-square flex items-center justify-center">
              {rendering ? (
                <p className="text-xs font-semibold text-gray-300">
                  Markalı görsel hazırlanıyor…
                </p>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`${activeShare.title} paylaşım kartı`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <p className="text-xs text-gray-400 px-4 text-center">
                  Görsel oluşturulamadı; aşağıdaki metin ile paylaşabilirsiniz.
                </p>
              )}
            </div>

            <pre className="whitespace-pre-wrap font-sans text-[12px] leading-relaxed text-zinc-300 bg-[#121214] rounded-xl p-3 border border-white/10 max-h-32 overflow-y-auto">
              {activeShare.text}
            </pre>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="w-full min-h-[44px] rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Görsel + Metin Paylaş</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors px-2"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCard}
                  disabled={!cardBlob}
                  className="min-h-[42px] rounded-xl bg-[#0D2B6B] hover:bg-[#1B4DB8] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors px-2"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Görseli İndir</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void copyShareText()}
                  className="flex-1 min-h-[40px] rounded-xl border border-white/15 hover:bg-white/10 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors px-3"
                >
                  {copiedState === "copied" ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-gray-500" aria-hidden="true" />
                  )}
                  <span>
                    {copiedState === "copied"
                      ? "Kopyalandı"
                      : copiedState === "failed"
                        ? "Kopyalanamadı"
                        : "Metni Kopyala"}
                  </span>
                </button>
              </div>

              <span
                role="status"
                aria-live="polite"
                className="text-center text-[12px] font-semibold text-emerald-700 min-h-[16px]"
              >
                {statusMessage}
              </span>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
