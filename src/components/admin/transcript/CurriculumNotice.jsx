import { AlertTriangle } from "lucide-react";

// Hapus tahunnya dari sini setelah daftar mata kuliahnya dicocokkan dengan dokumen kurikulum resmi
const BELUM_DIVALIDASI = ["2018"];

/** Catatan validasi ulang untuk kurikulum yang belum disusun dari dokumen resminya. */
const CurriculumNotice = ({ kurikulum }) =>
  BELUM_DIVALIDASI.includes(kurikulum) && (
    <div role="note" className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
      <div>
        <p className="font-bold">Kurikulum {kurikulum} perlu divalidasi ulang</p>
        <p>
          Dokumen kurikulum resminya belum dimapping. Daftar mata kuliah di sini disusun dari transkrip yang sudah terbit, jadi
          cocokkan kode, nama, sks, dan semesternya sebelum PDF dipakai.
        </p>
      </div>
    </div>
  );

export default CurriculumNotice;
