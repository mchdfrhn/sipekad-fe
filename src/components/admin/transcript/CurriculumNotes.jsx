import { AlertTriangle, CheckCircle2, ChevronRight, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import TargetSelect from "./TargetSelect";
import { ROMAN } from "./semester";

const AUTO = "__auto";
const OUTSIDE = "__luar";

const describe = (note, tahun) => {
  const { tujuan, kurikulumLain: lain, status } = note;
  if (note.konversi && !tujuan) return "Sengaja dicetak di luar kurikulum.";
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

const NoteRow = ({ note, tujuan, tahun, busy, onConvert }) => {
  const perluDipilih = note.status === "luar" && !note.konversi;
  return (
    <li className="border-t border-gray-100 px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-[#2B3674]">
          {note.nama}
          <span className="font-normal text-[#5A6785]">
            {" "}
            · {note.kode} · {note.sks} sks · nilai {note.huruf || "-"}
          </span>
        </p>
        <p className="text-[13px] text-[#5A6785] mt-0.5">{describe(note, tahun)}</p>
      </div>
      <TargetSelect
        className={`lg:w-72 ${perluDipilih ? "border-amber-400" : ""}`}
        label={`Konversi ${note.kode} ${note.nama}`}
        tujuan={tujuan}
        value={note.konversi ? (note.konversi.kode ?? OUTSIDE) : AUTO}
        disabled={busy}
        onChange={(v) => onConvert(note, v === AUTO ? undefined : v === OUTSIDE ? null : v)}
      >
        <option value={AUTO}>{perluDipilih ? "Pilih mata kuliah tujuan" : "Otomatis"}</option>
        <option value={OUTSIDE}>Cetak di luar kurikulum</option>
      </TargetSelect>
    </li>
  );
};

/** Catatan mata kuliah yang tidak persis cocok dengan kurikulum; yang perlu keputusan selalu di atas. */
const CurriculumNotes = ({ transcript, busy, onConvert }) => {
  const { catatan, tujuan, kurikulum } = transcript;
  const perlu = catatan.filter((c) => c.status === "luar" && !c.konversi);
  const dikonversi = catatan.filter((c) => c.konversi);
  const otomatis = catatan.filter((c) => c.status !== "luar" && !c.konversi);
  const rows = (notes) => (
    <ul>
      {notes.map((note, i) => (
        <NoteRow
          key={`${note.kode}-${note.nama}-${i}`}
          note={note}
          tujuan={tujuan}
          tahun={kurikulum.dipakai}
          busy={busy}
          onConvert={onConvert}
        />
      ))}
    </ul>
  );

  return (
    <Card className={perlu.length > 0 ? "border-amber-300" : ""}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-bold text-[#2B3674] flex items-center gap-2">
          {perlu.length > 0 ? (
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
          )}
          {perlu.length > 0
            ? `${perlu.length} mata kuliah perlu tujuan konversi`
            : `Semua mata kuliah sudah sesuai kurikulum ${kurikulum.dipakai}`}
          {busy && <Loader2 className="h-4 w-4 animate-spin text-gray-500" aria-label="Memuat" />}
        </CardTitle>
        {perlu.length > 0 && (
          <CardDescription>
            Pilihanmu langsung tersimpan dan berlaku untuk semua mahasiswa kurikulum {kurikulum.dipakai}. Yang tidak dipilih
            dicetak di bagian terpisah.
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="p-0">
        {perlu.length > 0 && rows(perlu)}
        {[
          { judul: "Sudah ditentukan", notes: dikonversi, open: true },
          { judul: "Disesuaikan otomatis", notes: otomatis, open: false },
        ].map(
          ({ judul, notes, open }) =>
            notes.length > 0 && (
              <details key={judul} open={open} className="group border-t border-gray-100">
                <summary className="flex cursor-pointer list-none items-center gap-2 px-4 sm:px-6 py-3 text-sm font-semibold text-[#2B3674] outline-none hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4318FF] [&::-webkit-details-marker]:hidden">
                  <ChevronRight className="h-4 w-4 text-gray-500 transition-transform group-open:rotate-90" />
                  {judul} ({notes.length})
                </summary>
                {rows(notes)}
              </details>
            ),
        )}
      </CardContent>
    </Card>
  );
};

export default CurriculumNotes;
