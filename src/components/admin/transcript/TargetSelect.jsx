import { cn } from "@/lib/utils";
import { ROMAN } from "./semester";

/** Pilihan mata kuliah tujuan konversi per semester. Nama di depan supaya bisa dicari dengan mengetik. children = opsi tambahan di atas. */
const TargetSelect = ({ tujuan, value, onChange, disabled, label, id, className, children }) => (
  <select
    id={id}
    aria-label={label}
    value={value}
    disabled={disabled}
    onChange={(e) => onChange(e.target.value)}
    className={cn(
      "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-[#2B3674] focus:ring-2 focus:ring-[#4318FF] outline-none disabled:opacity-60",
      className,
    )}
  >
    {children}
    {ROMAN.map((semester, i) => {
      const slots = tujuan.filter((s) => s.semester === i + 1);
      return (
        slots.length > 0 && (
          <optgroup key={semester} label={`Semester ${semester}`}>
            {slots.map((s) => (
              <option key={s.kode} value={s.kode}>
                {s.nama} ({s.kode}, {s.sks} sks){s.terisi ? " - sudah ada nilai" : ""}
              </option>
            ))}
          </optgroup>
        )
      );
    })}
  </select>
);

export default TargetSelect;
