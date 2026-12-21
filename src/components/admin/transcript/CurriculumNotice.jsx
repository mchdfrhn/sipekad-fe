import { AlertTriangle } from "lucide-react";

/** Catatan untuk kurikulum yang daftarnya belum dicocokkan dengan dokumen resminya. children = tombol tindakan. */
const CurriculumNotice = ({ kurikulum, children }) => (
  <div role="note" className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
    <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
    <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1 basis-72">
        <p className="font-bold">Kurikulum {kurikulum} perlu divalidasi ulang</p>
        <p>
          Daftar mata kuliahnya belum dicocokkan dengan dokumen kurikulum resmi. Periksa kode, nama, sks, dan semesternya
          sebelum PDF dipakai.
        </p>
      </div>
      {children}
    </div>
  </div>
);

export default CurriculumNotice;
