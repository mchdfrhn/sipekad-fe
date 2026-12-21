import { AlertTriangle, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
const AUTO = "__auto";
const OUTSIDE = "__luar";

const STATUS = {
  luar: { label: "Di luar kurikulum", className: "bg-amber-100 text-amber-800" },
  manual: { label: "Dipetakan manual", className: "bg-indigo-50 text-[#4318FF]" },
  disesuaikan: { label: "Disesuaikan otomatis", className: "bg-gray-100 text-gray-700" },
};

const describe = (note, tahun) => {
  if (note.tujuan) {
    return `Dicetak sebagai ${note.tujuan.kode} ${note.tujuan.nama} (semester ${ROMAN[note.tujuan.semester - 1]}).`;
  }
  if (note.kurikulumLain) {
    const lain = note.kurikulumLain;
    return `Tidak ada di kurikulum ${tahun}, tapi ada di kurikulum ${lain.kurikulum}: ${lain.kode} ${lain.nama} (semester ${ROMAN[lain.semester - 1]}).`;
  }
  return "Tidak ada di kurikulum manapun.";
};

/** Pilihan tujuan: slot kurikulum yang masih kosong ditambah tujuan saat ini, per semester. */
const targetGroups = (slotKosong, tujuan) => {
  const slots = [...slotKosong];
  if (tujuan && !slots.some((s) => s.kode === tujuan.kode)) slots.push(tujuan);
  return ROMAN.map((label, i) => ({ label, slots: slots.filter((s) => s.semester === i + 1) })).filter((g) => g.slots.length);
};

/** Catatan mata kuliah yang tidak persis cocok dengan kurikulum, beserta pemetaan ulangnya. */
const CurriculumNotes = ({ transcript, busy, onRemap }) => {
  const { catatan, slotKosong, kurikulum } = transcript;
  const luar = catatan.filter((c) => c.status === "luar" && !c.manual).length;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-bold text-[#2B3674] flex items-center gap-2">
          Catatan pemetaan ({catatan.length})
          {busy && <Loader2 className="h-4 w-4 animate-spin text-gray-400" aria-label="Menyimpan" />}
        </CardTitle>
        <CardDescription>
          {catatan.length === 0
            ? `Semua mata kuliah cocok dengan kurikulum ${kurikulum.dipakai}.`
            : `Pemetaan yang kamu ubah berlaku untuk semua mahasiswa kurikulum ${kurikulum.dipakai} dengan mata kuliah yang sama.`}
        </CardDescription>
        {luar > 0 && (
          <p className="text-sm bg-amber-50 text-amber-800 border border-amber-100 rounded-lg p-3 flex gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            {luar} mata kuliah belum masuk kurikulum {kurikulum.dipakai}. Petakan ulang, atau biarkan tercetak di bagian terpisah.
          </p>
        )}
      </CardHeader>
      {catatan.length > 0 && (
        <CardContent className="p-0">
          <ul>
            {catatan.map((note, i) => {
              const value = !note.manual ? AUTO : (note.tujuan?.kode ?? OUTSIDE);
              return (
                <li
                  key={`${note.kode}-${note.nama}-${i}`}
                  className={`border-t border-gray-100 px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center gap-3 ${note.status === "luar" ? "bg-amber-50/60" : ""}`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#2B3674]">
                      {note.kode} {note.nama}
                      <span className="font-normal text-[#718096]">
                        {" "}
                        · {note.sks} sks · nilai {note.huruf || "-"}
                      </span>
                    </p>
                    <p className="text-xs text-[#718096] mt-0.5">
                      <span className={`inline-block rounded-full px-2 py-0.5 mr-1.5 font-semibold ${STATUS[note.status].className}`}>
                        {STATUS[note.status].label}
                      </span>
                      {describe(note, kurikulum.dipakai)}
                    </p>
                  </div>
                  <select
                    aria-label={`Petakan ${note.kode} ${note.nama}`}
                    value={value}
                    disabled={busy}
                    onChange={(e) => onRemap(note, e.target.value === AUTO ? undefined : e.target.value === OUTSIDE ? null : e.target.value)}
                    className="w-full lg:w-72 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-[#2B3674] focus:ring-2 focus:ring-[#4318FF] outline-none disabled:opacity-60"
                  >
                    <option value={AUTO}>{note.status === "luar" && !note.manual ? "Pilih mata kuliah kurikulum" : "Otomatis"}</option>
                    <option value={OUTSIDE}>Cetak di luar kurikulum</option>
                    {targetGroups(slotKosong, note.tujuan).map((g) => (
                      <optgroup key={g.label} label={`Semester ${g.label}`}>
                        {g.slots.map((s) => (
                          <option key={s.kode} value={s.kode}>
                            {s.kode} {s.nama}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </li>
              );
            })}
          </ul>
        </CardContent>
      )}
    </Card>
  );
};

export default CurriculumNotes;
