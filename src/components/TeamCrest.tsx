import { Shield } from "lucide-react";
import { getTeamInitials } from "../lib/selectors";
import { APP_HEADER_LOGO_PATH } from "../types/gencsaha";

interface TeamCrestProps {
  name: string;
  isKasimpasa?: boolean;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES = {
  sm: "w-8 h-8 text-[10px]",
  md: "w-11 h-11 text-xs",
  lg: "w-14 h-14 text-sm",
};

export function TeamCrest({
  name,
  isKasimpasa = false,
  size = "md",
}: TeamCrestProps) {
  if (isKasimpasa) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} rounded-xl bg-gradient-to-br from-[#012169] to-[#1D63DC] p-0.5 ring-1 ring-sky-400/50 shadow-md shrink-0 overflow-hidden`}
        title={name}
      >
        <img
          src={APP_HEADER_LOGO_PATH}
          alt="Kasımpaşa SK"
          className="w-full h-full object-cover rounded-[10px]"
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-xl bg-[#0B2B6B] border border-white/15 text-sky-100 font-brand font-extrabold flex items-center justify-center relative shrink-0 select-none`}
      title={name}
    >
      <Shield
        className="w-4/5 h-4/5 text-white/10 absolute"
        aria-hidden="true"
      />
      <span className="relative z-10 tracking-tight">
        {getTeamInitials(name)}
      </span>
    </div>
  );
}
