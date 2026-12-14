import { Share2 } from "lucide-react";

interface ShareTriggerButtonProps {
  onClick: () => void;
  label?: string;
  ariaLabel: string;
  variant?: "pill" | "ghost" | "dark";
}

export function ShareTriggerButton({
  onClick,
  label,
  ariaLabel,
  variant = "pill",
}: ShareTriggerButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-1 rounded-full font-bold transition-colors shrink-0";
  const styles =
    variant === "dark"
      ? "bg-white/12 hover:bg-white/20 text-white border border-white/20 px-2.5 py-1 text-[12px] min-h-[30px]"
      : variant === "ghost"
        ? "text-zinc-400 hover:text-white hover:bg-white/10 px-2 py-1 text-[12px] min-h-[28px]"
        : "bg-[#0D2B6B]/60 hover:bg-[#0D2B6B] text-white border border-white/15 px-2.5 py-1 text-[12px] min-h-[30px]";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`${base} ${styles}`}
    >
      <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {label && <span>{label}</span>}
    </button>
  );
}
