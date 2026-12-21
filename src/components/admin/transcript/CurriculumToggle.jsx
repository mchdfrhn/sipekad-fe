import { cn } from "@/lib/utils";

/** Pilihan tahun kurikulum: semua opsi terlihat dan cukup satu klik. */
const CurriculumToggle = ({ options, value, onChange, disabled, prefix = "", className }) => (
  <div role="group" aria-label="Kurikulum" className={cn("flex gap-1 rounded-xl p-1", className)}>
    {options.map((k) => (
      <button
        key={k}
        type="button"
        aria-pressed={k === value}
        disabled={disabled}
        onClick={() => k !== value && onChange(k)}
        className={cn(
          "flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#4318FF] focus-visible:ring-offset-1 disabled:opacity-60",
          k === value ? "bg-[#4318FF] text-white" : "text-[#5A6785] hover:text-[#2B3674]",
        )}
      >
        {prefix}
        {k}
      </button>
    ))}
  </div>
);

export default CurriculumToggle;
