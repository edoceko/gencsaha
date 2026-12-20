import { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, MessageSquarePlus, Send, X } from "lucide-react";
import { getFeedbackApiUrl } from "../lib/liveSync";

type FeedbackCategory = "FEATURE" | "BUG" | "DATA" | "OTHER";

const CATEGORIES: { id: FeedbackCategory; label: string }[] = [
  { id: "FEATURE", label: "Yeni Özellik" },
  { id: "BUG", label: "Hata Bildir" },
  { id: "DATA", label: "Skor / Saha" },
  { id: "OTHER", label: "Diğer" },
];

interface FeedbackModalProps {
  open: boolean;
  screenContext: string;
  onClose: () => void;
}

export function FeedbackModal({
  open,
  screenContext,
  onClose,
}: FeedbackModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const messageId = useId();
  const contactId = useId();

  const [category, setCategory] = useState<FeedbackCategory>("FEATURE");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      setErrorMsg(null);
      setSubmitted(false);
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = message.trim();
    if (trimmed.length < 8) {
      setErrorMsg("Lütfen en az 8 karakterlik bir mesaj yazın.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const resp = await fetch(getFeedbackApiUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          message: trimmed,
          contact: contact.trim(),
          context: screenContext,
          website,
        }),
      });

      const data = (await resp.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!resp.ok || !data?.ok) {
        throw new Error(
          data?.error || "Gönderilemedi. Lütfen biraz sonra tekrar deneyin."
        );
      }

      setSubmitted(true);
      setMessage("");
      setContact("");
      setWebsite("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Bağlantı hatası. Lütfen tekrar deneyin."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={handleBackdropClick}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-[#111318] text-white border border-white/15 p-0 shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#0D2B6B] border border-sky-400/30 flex items-center justify-center shrink-0">
              <MessageSquarePlus
                className="w-4 h-4 text-sky-300"
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="text-sm font-extrabold text-white">
                Öneri &amp; Hata Bildirimi
              </h2>
              <p className="text-[11px] text-zinc-400">
                Anonim olarak doğrudan geliştiriciye iletilir.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Pencereyi kapat"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {submitted ? (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-4 text-center space-y-3">
            <CheckCircle2
              className="w-8 h-8 text-emerald-400 mx-auto"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-bold text-white">
                Teşekkürler, mesajın iletildi!
              </p>
              <p className="text-xs text-zinc-300">
                Önerin veya hata bildirimin incelenmek üzere doğrudan ulaştı.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-white text-black py-2.5 text-xs font-extrabold hover:bg-zinc-200 transition-colors"
            >
              Tamam
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Gizli honeypot alanı */}
            <div className="sr-only" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Konu
              </span>
              <div
                className="grid grid-cols-2 gap-1.5"
                role="radiogroup"
                aria-label="Bildirim konusu"
              >
                {CATEGORIES.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setCategory(cat.id)}
                      className={`rounded-xl px-3 py-2 text-xs font-bold border transition-colors ${
                        active
                          ? "bg-[#0D2B6B] border-sky-400/60 text-white"
                          : "bg-black/40 border-white/10 text-zinc-300 hover:border-white/25"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor={messageId}
                  className="text-[11px] font-bold uppercase tracking-wider text-zinc-400"
                >
                  Mesajın
                </label>
                <span className="text-[11px] text-zinc-500 tabular-nums">
                  {message.length}/1000
                </span>
              </div>
              <textarea
                id={messageId}
                required
                minLength={8}
                maxLength={1000}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Önerini, fark ettiğin hatayı veya eklenmesini istediğin özelliği kısaca yaz..."
                className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400 resize-none leading-relaxed"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={contactId}
                className="text-[11px] font-bold text-zinc-400"
              >
                İletişim{" "}
                <span className="font-normal text-zinc-500">(isteğe bağlı)</span>
              </label>
              <input
                id={contactId}
                type="text"
                maxLength={120}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Dönüş istersen e-posta/telefon — boş bırakabilirsin"
                className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-xl bg-red-950/60 border border-red-500/40 px-3 py-2 text-xs text-red-200"
              >
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || message.trim().length < 8}
              className="w-full rounded-xl bg-white text-black py-2.5 px-4 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-zinc-200 disabled:opacity-45 disabled:cursor-not-allowed transition-colors min-h-[42px]"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{submitting ? "Gönderiliyor..." : "Gönder"}</span>
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
