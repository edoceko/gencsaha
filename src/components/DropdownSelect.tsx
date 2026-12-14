import { useId } from "react";
import { ChevronDown } from "lucide-react";

interface SelectOption {
  value: string;
  label: string;
}

interface DropdownSelectProps {
  label: string;
  value: string;
  options: SelectOption[];
  placeholderOption?: string;
  onChange: (value: string) => void;
}

export function DropdownSelect({
  label,
  value,
  options,
  placeholderOption,
  onChange,
}: DropdownSelectProps) {
  const selectId = useId();

  return (
    <div>
      <label
        htmlFor={selectId}
        className="block text-[12px] font-medium text-zinc-400 mb-1"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="appearance-none border border-white/15 rounded-lg p-3 pr-10 w-full bg-[#141416] text-sm font-medium text-white min-h-[44px]"
        >
          {placeholderOption && (
            <option value="ALL" className="bg-[#141416] text-white">
              {placeholderOption}
            </option>
          )}
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              className="bg-[#141416] text-white"
            >
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="w-4 h-4 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
