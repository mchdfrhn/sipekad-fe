import { AlertTriangle, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import TargetSelect from "./TargetSelect";
import { ROMAN } from "./semester";

const AUTO = "__auto";
const OUTSIDE = "__luar";

const STATUS = {
  luar: { label: "Di luar kurikulum", className: "bg-amber-100 text-amber-800" },
  konversi: { label: "Dikonversi", className: "bg-indigo-50 text-[#4318FF]" },
  digabung: { label: "Digabung", className: "bg-indigo-50 text-[#4318FF]" },
  disesuaikan: { label: "Disesuaikan otomatis", className: "bg-gray-100 text-gray-700" },
};

const describe = (note, tahun) => {
  const { tujuan, kurikulumLain: lain, status } = note;
  if (tujuan) {
    const nama = `${tujuan.kode} ${tujuan.nama} (semester ${ROMAN[tujuan.semester - 1]})`;
    if (status === "digabung") {
      return `Masuk ke ${nama}. Nilai tertinggi yang dipakai: ${note.dipakai.huruf || "-"} dari ${note.dipakai.nama}.`;
    }
    if (status === "konversi") {
      return `Dikonversi ke ${nama}${tujuan.sks === note.sks ? "" : `, ${note.sks} sks menjadi ${tujuan.sks} sks`}.`;
    }
    return `Dicetak sebagai ${nama}.`;
  }
  if (lain) {
    return `Tidak ada di kurikulum ${tahun}, tapi ada di kurikulum ${lain.kurikulum}: ${lain.kode} ${lain.nama} (semester ${ROMAN[lain.semester - 1]}).`;
  }
  return "Tidak ada di kurikulum manapun.";
};

/** Catatan mata kuliah yang tidak persis cocok dengan kurikulum, beserta konversinya. */
const CurriculumNotes = ({ transcript, busy, onConvert }) => {
  const { catatan, tujuan, kurikulum } = transcript;
  const belumDiputuskan = catatan.filter((c) => c.status === "luar" && !c.konversi).length;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-bold text-[#2B3674] flex items-center gap-2">
          Catatan mata kuliah ({catatan.length})
          {busy && <Loader2 className="h-4 w-4 animate-spin text-gray-400" aria-label="Menyimpan" />}
        </CardTitle>
        <CardDescription>
          {catatan.length === 0
            ? `Semua mata kuliah cocok dengan kurikulum ${kurikulum.dipakai}.`
            : `Konversi yang kamu pilih berlaku untuk semua mahasiswa kurikulum ${kurikulum.dipakai} dengan mata kuliah yang sama.`}
        </CardDescription>
        {belumDiputuskan > 0 && (
          <p className="text-sm bg-amber-50 text-amber-800 border border-amber-100 rounded-lg p-3 flex gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            {belumDiputuskan} mata kuliah belum masuk kurikulum {kurikulum.dipakai}. Pilih mata kuliah tujuannya, atau biarkan
            tercetak di bagian terpisah.
          </p>
        )}
      </CardHeader>
      {catatan.length > 0 && (
        <CardContent className="p-0">
          <ul>
            {catatan.map((note, i) => (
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
                <TargetSelect
                  className="lg:w-72"
                  label={`Konversi ${note.kode} ${note.nama}`}
                  tujuan={tujuan}
                  value={note.konversi ? (note.konversi.kode ?? OUTSIDE) : AUTO}
                  disabled={busy}
                  onChange={(v) => onConvert(note, v === AUTO ? undefined : v === OUTSIDE ? null : v)}
                >
                  <option value={AUTO}>{note.status === "luar" && !note.konversi ? "Pilih mata kuliah tujuan" : "Otomatis"}</option>
                  <option value={OUTSIDE}>Cetak di luar kurikulum</option>
                </TargetSelect>
              </li>
            ))}
          </ul>
        </CardContent>
      )}
    </Card>
  );
};

export default CurriculumNotes;
