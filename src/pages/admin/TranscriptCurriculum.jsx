import { useCallback, useEffect, useState } from "react";
import { BookOpen, CheckCircle2, Pencil, Plus, RotateCcw } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/Loading";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import CourseDialog from "@/components/admin/transcript/CourseDialog";
import CurriculumNotice from "@/components/admin/transcript/CurriculumNotice";
import CurriculumToggle from "@/components/admin/transcript/CurriculumToggle";
import { hapusItem, isGrup, jumlahMk, simpanItem, totalSks } from "@/components/admin/transcript/curriculum";
import { ROMAN } from "@/components/admin/transcript/semester";
import { useToast } from "@/utils/hooks/useToast";
import { getCurriculum, resetCurriculum, saveCurriculum } from "@/utils/api/transcript";

const KURIKULUM = ["2018", "2022", "2024"];

const Baris = ({ kode, nama, sks, menjorok, tebal, onEdit }) => (
  <li className="flex items-center gap-3 border-t border-gray-100 py-1.5 pl-4 pr-2 text-sm text-[#2B3674]">
    <span className={`w-20 shrink-0 font-mono sm:w-24 text-xs text-[#5A6785] ${menjorok ? "pl-3" : ""}`}>{kode}</span>
    <span className={`min-w-0 flex-1 ${tebal ? "font-semibold" : ""}`}>{nama}</span>
    <span className="shrink-0 tabular-nums text-[#5A6785]">{sks ? `${sks} sks` : ""}</span>
    <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label={`Ubah ${nama}`} onClick={onEdit}>
      <Pencil className="h-4 w-4 text-[#5A6785]" />
    </Button>
  </li>
);

const TranscriptCurriculum = () => {
  const { showToast } = useToast();
  const [tahun, setTahun] = useState("2022");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  // Menyimpan data saat dibuka, supaya perubahan admin lain terdeteksi dan tidak salah baris
  const [dialog, setDialog] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (k) => {
    const res = await getCurriculum(k);
    if (res.status === "success") {
      setData(res.data);
      setError("");
    } else {
      setError(res.message);
    }
  }, []);

  useEffect(() => {
    load(tahun);
  }, [tahun, load]);

  // Jawaban untuk tahun yang sudah ditinggalkan tidak ditampilkan
  const current = data?.tahun === tahun ? data : null;

  /** Mengembalikan pesan galat, atau kosong bila berhasil. */
  const simpan = async (dasar, perubahan, pesan) => {
    const res = await saveCurriculum(dasar.tahun, {
      versi: dasar.versi,
      semester: dasar.semester,
      perluValidasi: dasar.perluValidasi,
      ...perubahan,
    });
    if (res.status !== "success") return res.message;
    await load(dasar.tahun);
    setDialog(null);
    showToast(pesan, "success");
    return "";
  };

  const simpanDialog = (isi) => {
    const { posisi, dasar } = dialog;
    const { jenis, s, i, j = null } = posisi;
    const lama = i === null ? null : jenis === "opsi" ? j !== null && dasar.semester[s][i].opsi[j][0] : jenis === "mk" && dasar.semester[s][i][0];
    return simpan(
      dasar,
      {
        semester: simpanItem(dasar.semester, posisi, isi),
        gantiKode: lama && lama !== isi.kode ? [{ dari: lama, ke: isi.kode }] : [],
      },
      `${jenis === "grup" ? isi.judul : isi.nama} disimpan`,
    );
  };

  const jalankan = async (fn) => {
    setBusy(true);
    const message = await fn();
    setBusy(false);
    if (message) {
      showToast(message, "error");
      load(tahun);
    }
  };

  const kembalikan = async () => {
    const res = await resetCurriculum(current.tahun, current.versi);
    if (res.status !== "success") return res.message;
    await load(current.tahun);
    showToast(res.message, "success");
    return "";
  };

  const buka = (posisi) => setDialog({ posisi, dasar: current });

  return (
    <div className="space-y-4">
      <PageHeader
        icon={BookOpen}
        title="Data Kurikulum"
        description="Mata kuliah per semester yang dipakai untuk menyusun transkrip S1 Teknik Sipil."
        backTo="/admin/transkrip"
        backLabel="Transkrip Generator"
        actions={<CurriculumToggle className="bg-white shadow-sm" options={KURIKULUM} value={tahun} onChange={setTahun} />}
      />

      {error && (
        <p role="alert" className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {!current && !error && (
        <div className="grid gap-4 xl:grid-cols-2">
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      )}

      {current && (
        <>
          {current.perluValidasi && (
            <CurriculumNotice kurikulum={tahun}>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => jalankan(() => simpan(current, { perluValidasi: false }, `Kurikulum ${tahun} ditandai sudah divalidasi`))}
              >
                <CheckCircle2 className="h-4 w-4" />
                Tandai sudah divalidasi
              </Button>
            </CurriculumNotice>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#5A6785]">
            <p>
              <span className="font-semibold text-[#2B3674]">
                {jumlahMk(current.semester)} mata kuliah, {totalSks(current.semester.flat())} sks
              </span>
              {" · "}
              {current.versi === 0
                ? "Daftar bawaan, belum pernah diubah"
                : `Diubah ${new Date(current.updatedAt).toLocaleDateString("id-ID", { dateStyle: "medium" })}${current.adminName ? ` oleh ${current.adminName}` : ""}`}
            </p>
            {current.versi > 0 && (
              <Button variant="outline" size="sm" disabled={busy} onClick={() => setResetting(true)}>
                <RotateCcw className="h-4 w-4" />
                Kembalikan ke bawaan
              </Button>
            )}
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-2">
            {current.semester.map((items, s) => (
              <Card key={ROMAN[s]} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex items-baseline justify-between px-4 py-3">
                    <h2 className="text-base font-bold text-[#2B3674]">Semester {ROMAN[s]}</h2>
                    <span className="pr-10 text-sm font-semibold tabular-nums text-[#5A6785]">{totalSks(items)} sks</span>
                  </div>
                  <ul>
                    {items.map((item, i) =>
                      isGrup(item) ? (
                        <li key={i} className="border-t border-gray-100 bg-[#F4F7FE]/60">
                          <ul>
                            <Baris
                              kode="Pilihan"
                              nama={item.nama || item.judul}
                              sks={item.sks}
                              tebal
                              onEdit={() => buka({ jenis: "grup", s, i })}
                            />
                            {item.opsi.map(([kode, nama], j) => (
                              <Baris key={kode} kode={kode} nama={nama} menjorok onEdit={() => buka({ jenis: "opsi", s, i, j })} />
                            ))}
                          </ul>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="mb-1 ml-4 text-[#4318FF]"
                            aria-label={`Tambah pilihan di ${item.nama || item.judul}`}
                            onClick={() => buka({ jenis: "opsi", s, i, j: null })}
                          >
                            <Plus className="h-4 w-4" />
                            Tambah pilihan
                          </Button>
                        </li>
                      ) : (
                        <Baris key={item[0]} kode={item[0]} nama={item[1]} sks={item[2]} onEdit={() => buka({ jenis: "mk", s, i })} />
                      ),
                    )}
                  </ul>
                  <div className="flex flex-wrap gap-1 border-t border-gray-100 p-2">
                    <Button type="button" variant="ghost" size="sm" className="text-[#4318FF]" onClick={() => buka({ jenis: "mk", s, i: null })}>
                      <Plus className="h-4 w-4" />
                      Mata kuliah
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="text-[#4318FF]" onClick={() => buka({ jenis: "grup", s, i: null })}>
                      <Plus className="h-4 w-4" />
                      Kelompok pilihan
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {!current.perluValidasi && (
            <Button
              variant="ghost"
              size="sm"
              className="text-[#5A6785]"
              disabled={busy}
              onClick={() => jalankan(() => simpan(current, { perluValidasi: true }, `Kurikulum ${tahun} ditandai perlu divalidasi`))}
            >
              Tandai perlu divalidasi ulang
            </Button>
          )}
        </>
      )}

      <CourseDialog
        posisi={dialog?.posisi ?? null}
        semester={dialog?.dasar.semester}
        onSave={simpanDialog}
        onDelete={() => simpan(dialog.dasar, { semester: hapusItem(dialog.dasar.semester, dialog.posisi) }, "Dihapus dari kurikulum")}
        onClose={() => {
          setDialog(null);
          load(tahun);
        }}
      />

      <ConfirmDialog
        isOpen={resetting}
        onClose={() => setResetting(false)}
        onConfirm={() => jalankan(kembalikan)}
        title="Kembalikan ke bawaan?"
        description={`Semua perubahan pada kurikulum ${tahun} akan hilang dan tidak bisa dikembalikan.`}
        confirmText="Kembalikan"
      />
    </div>
  );
};

export default TranscriptCurriculum;
