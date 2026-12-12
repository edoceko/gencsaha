import { useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle, Share2, X } from "lucide-react";
import { useAppStore } from "../store/useAppStore";

export function ShareSheetModal() {
  const activeShare = useAppStore((s) => s.activeShare);
  const closeShare = useAppStore((s) => s.closeShare);
  const [copied, setCopied] = useState(false);

  if (!activeShare) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeShare.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: activeShare.title,
          text: activeShare.text,
          url: activeShare.url,
        });
        closeShare();
      } catch {
        // cancelled
      }
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(activeShare.text)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#010E2A]/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Paylaş"
      onClick={closeShare}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#062052] border border-white/15 p-4 space-y-3 shadow-2xl text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <h2 className="text-sm font-bold">Veli Grubunda Paylaş</h2>
          </div>
          <button
            type="button"
            onClick={closeShare}
            aria-label="Kapat"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <pre className="whitespace-pre-wrap font-sans text-xs bg-[#011640] border border-white/10 rounded-xl p-3 text-sky-100 leading-relaxed max-h-48 overflow-y-auto">
          {activeShare.text}
        </pre>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 min-h-[42px]"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            WhatsApp
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-xl bg-[#1D63DC] hover:bg-sky-500 text-white py-2.5 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 min-h-[42px]"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                Kopyalandı
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                Metni Kopyala
              </>
            )}
          </button>
        </div>

        {"share" in navigator && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="w-full rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            Diğer Uygulamalarla Paylaş
          </button>
        )}
      </div>
    </div>
  );
}
