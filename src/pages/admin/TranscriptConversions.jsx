import { useCallback, useEffect, useState } from "react";
import { ArrowRightLeft, Loader2, Plus, Trash2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/Loading";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import TargetSelect from "@/components/admin/transcript/TargetSelect";
import { useToast } from "@/utils/hooks/useToast";
import { getCourseConversions, saveCourseConversion } from "@/utils/api/transcript";

const KURIKULUM = ["2022", "2024"];
const OUTSIDE = "__luar";
const EMPTY_FORM = { sumberKode: "", sumberNama: "", kode: "" };
const toKode = (value) => (value === OUTSIDE ? null : value);

const TranscriptConversions = () => {
  const { showToast } = useToast();
  const [kurikulum, setKurikulum] = useState(KURIKULUM[0]);
  const [dataByYear, setDataByYear] = useState({});
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async (tahun) => {
    const res = await getCourseConversions(tahun);
    if (res.status === "success") {
      setDataByYear((prev) => ({ ...prev, [tahun]: res.data }));
      setError("");
    } else {
      setError(res.message);
    }
  }, []);

  useEffect(() => {
    load(kurikulum);
  }, [kurikulum, load]);

  const current = dataByYear[kurikulum] || null;

  const save = async (source, kode) => {
    setSaving(true);
    const res = await saveCourseConversion({ kurikulum, sumberKode: source.sumberKode, sumberNama: source.sumberNama }, kode);
    if (res.status === "success") await load(kurikulum);
    setSaving(false);
    showToast(res.message, res.status === "success" ? "success" : "error");
    return res.status === "success";
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (await save({ sumberKode: form.sumberKode.trim(), sumberNama: form.sumberNama.trim() }, toKode(form.kode))) {
      setForm(EMPTY_FORM);
    }
  };

  const outsideOption = <option value={OUTSIDE}>Cetak di luar kurikulum</option>;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={ArrowRightLeft}
        title="Daftar Konversi"
        description="Mata kuliah yang sudah diputuskan dikonversi ke mata kuliah kurikulum S1 Teknik Sipil."
        backTo="/admin/transkrip"
        backLabel="Transkrip Generator"
        actions={
          <div role="group" aria-label="Kurikulum" className="flex gap-1 rounded-xl bg-white p-1 shadow-sm">
            {KURIKULUM.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={k === kurikulum}
                onClick={() => {
                  setKurikulum(k);
                  setForm(EMPTY_FORM);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  k === kurikulum ? "bg-[#4318FF] text-white" : "text-[#718096] hover:text-[#2B3674]"
                }`}
              >
                Kurikulum {k}
              </button>
            ))}
          </div>
        }
      />

      {error && (
        <p role="alert" className="text-sm bg-red-50 text-red-600 p-3 rounded-lg border border-red-100">
          {error}
        </p>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold text-[#2B3674]">Tambah konversi</CardTitle>
          <CardDescription>
            Isi kode dan nama seperti di SIAKAD. Transkrip memakai sks mata kuliah tujuan, dan nilai tertinggi bila tujuannya punya
            lebih dari satu nilai.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-[9rem_1fr_1fr_auto] gap-3 md:items-end">
            <div className="space-y-1">
              <label htmlFor="sumber-kode" className="text-sm font-semibold text-[#2B3674]">
                Kode asal
              </label>
              <Input
                id="sumber-kode"
                required
                maxLength={30}
                value={form.sumberKode}
                onChange={(e) => setForm({ ...form, sumberKode: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="sumber-nama" className="text-sm font-semibold text-[#2B3674]">
                Mata kuliah asal
              </label>
              <Input
                id="sumber-nama"
                required
                maxLength={255}
                value={form.sumberNama}
                onChange={(e) => setForm({ ...form, sumberNama: e.target.value })}
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label htmlFor="tujuan" className="text-sm font-semibold text-[#2B3674]">
                Mata kuliah tujuan
              </label>
              <TargetSelect
                id="tujuan"
                className="h-11"
                tujuan={current?.tujuan || []}
                value={form.kode}
                disabled={!current}
                onChange={(kode) => setForm({ ...form, kode })}
              >
                <option value="" disabled>
                  Pilih mata kuliah tujuan
                </option>
                {outsideOption}
              </TargetSelect>
            </div>
            <Button type="submit" disabled={saving || !current || !form.kode || !form.sumberKode.trim() || !form.sumberNama.trim()}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
              Simpan
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold text-[#2B3674]">
            Konversi kurikulum {kurikulum}
            {current ? ` (${current.konversi.length})` : ""}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!current ? (
            !error && (
              <div className="px-6 pb-6 space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            )
          ) : current.konversi.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-[#718096]">
              Belum ada konversi. Tambahkan di atas, atau pilih langsung dari catatan mata kuliah saat memeriksa transkrip.
            </p>
          ) : (
            <ul>
              {current.konversi.map((k) => (
                <li
                  key={`${k.sumberKode}|${k.sumberNama}`}
                  className="border-t border-gray-100 px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#2B3674]">
                      {k.sumberKode} {k.sumberNama}
                    </p>
                    <p className="text-xs text-[#718096]">
                      Diubah {new Date(k.updatedAt).toLocaleDateString("id-ID", { dateStyle: "medium" })}
                      {k.adminName ? ` oleh ${k.adminName}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 lg:w-[28rem]">
                    <TargetSelect
                      className="min-w-0"
                      label={`Tujuan ${k.sumberKode} ${k.sumberNama}`}
                      tujuan={current.tujuan}
                      value={k.kode ?? OUTSIDE}
                      disabled={saving}
                      onChange={(v) => save(k, toKode(v))}
                    >
                      {outsideOption}
                    </TargetSelect>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="shrink-0"
                      disabled={saving}
                      aria-label={`Hapus konversi ${k.sumberKode} ${k.sumberNama}`}
                      onClick={() => setDeleting(k)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          save(deleting, undefined);
          setDeleting(null);
        }}
        title="Hapus konversi?"
        description={
          deleting
            ? `${deleting.sumberKode} ${deleting.sumberNama} akan kembali dicocokkan otomatis di transkrip berikutnya. PDF yang sudah dibuat tidak berubah.`
            : ""
        }
        confirmText="Hapus"
      />
    </div>
  );
};

export default TranscriptConversions;
