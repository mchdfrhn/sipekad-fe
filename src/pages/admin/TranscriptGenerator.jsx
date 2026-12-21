import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { format } from "date-fns";
import { FileText, RefreshCw, Eye, AlertTriangle, Info, History, ArrowRightLeft, BookOpen, ClipboardList, Send } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/Loading";
import DatePicker from "@/components/ui/DatePicker";
import CurriculumNotice from "@/components/admin/transcript/CurriculumNotice";
import CurriculumNotes from "@/components/admin/transcript/CurriculumNotes";
import CurriculumToggle from "@/components/admin/transcript/CurriculumToggle";
import PdfPreviewDialog from "@/components/admin/transcript/PdfPreviewDialog";
import StudentSearch, { NIM_PATTERN } from "@/components/admin/transcript/StudentSearch";
import TranscriptLogTable from "@/components/admin/transcript/TranscriptLogTable";
import { fmt2, formatDateTime } from "@/components/admin/transcript/format";
import { adaBedaSks, saranPesan } from "@/components/admin/transcript/pesan";
import { useToast } from "@/utils/hooks/useToast";
import {
  getTranscript,
  generateTranscriptPdf,
  getTranscriptLogs,
  saveCourseConversion,
  saveBlob,
  sendTranscriptToRequest,
} from "@/utils/api/transcript";
import { getRequestDetail } from "@/utils/api/request";

const TABS = [
  { id: "siakad", label: "Data SIAKAD" },
  { id: "kurikulum", label: "Kurikulum" },
];
// Status pengajuan yang bisa langsung dijawab dari halaman ini
const BISA_DIKIRIM = new Set(["reviewing", "processing"]);
const KIRIM = { label: "Kirim & selesaikan pengajuan", busyLabel: "Mengirim...", icon: Send };
// Ditampilkan di Catatan mata kuliah, jadi tidak diulang di kartu Peringatan data
const MAPPING_CODES = new Set(["OUTSIDE_CURRICULUM", "CURRICULUM_MAPPED"]);

const TranscriptGenerator = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // Mahasiswa yang dibuka ditentukan URL, jadi tombol Kembali, Back browser, dan menu samping konsisten
  const nimParam = searchParams.get("nim") || "";
  const openNim = NIM_PATTERN.test(nimParam) ? nimParam : "";
  // Dibuka dari detail pengajuan: hasilnya dikirim ke pengajuan itu, bukan diunduh
  const pengajuanId = searchParams.get("pengajuan") || "";
  const [pengajuanDimuat, setPengajuanDimuat] = useState(null);
  const [pesanDiubah, setPesanDiubah] = useState(null);
  const [query, setQuery] = useState(openNim);
  const [transcript, setTranscript] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tanggalCetak, setTanggalCetak] = useState(format(new Date(), "yyyy-MM-dd"));
  const [nomor, setNomor] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [tab, setTab] = useState("siakad");
  const [converting, setConverting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [logs, setLogs] = useState([]);
  // Transkrip yang sudah pernah dibuat untuk mahasiswa yang sedang dibuka
  const [sebelumnya, setSebelumnya] = useState(null);
  const loadSeq = useRef(0);

  const loadLogs = useCallback(async () => {
    const res = await getTranscriptLogs({ limit: 5 });
    if (res.status === "success") setLogs(res.data);
  }, []);

  const loadSebelumnya = useCallback(async (nim) => {
    const res = await getTranscriptLogs({ nim, limit: 1 });
    setSebelumnya(res.status === "success" && res.total > 0 ? { nim, total: res.total, terakhir: res.data[0] } : null);
  }, []);

  const loadTranscript = useCallback(
    async (nim, { refresh = false, kurikulum } = {}) => {
      // Muat ulang atau ganti kurikulum: data lama tetap tampil sampai yang baru datang
      const keep = refresh || Boolean(kurikulum);
      setLoading(true);
      setError("");
      if (!keep) setTab("siakad");
      if (!keep) setTranscript(null);
      const seq = ++loadSeq.current;
      const res = await getTranscript(nim, { refresh, kurikulum });
      // Mahasiswa lain sudah dipilih atau pencarian dikosongkan
      if (seq !== loadSeq.current) return;
      if (res.status === "success") {
        setTranscript(res.data);
      } else {
        setError(res.message);
        if (!keep) setTranscript(null);
      }
      setLoading(false);
    },
    [],
  );

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    setQuery(openNim);
    if (openNim) {
      loadTranscript(openNim);
      loadSebelumnya(openNim);
      return;
    }
    // Kembali ke tampilan awal; hasil yang masih dimuat diabaikan
    loadSeq.current += 1;
    setLoading(false);
    setError("");
    setTranscript(null);
    setPreviewOpen(false);
  }, [openNim, loadTranscript, loadSebelumnya]);

  useEffect(() => {
    setPesanDiubah(null);
    if (!pengajuanId) return;
    let batal = false;
    let data = null;
    getRequestDetail(pengajuanId, (d) => (data = d), () => {}).then(() => {
      if (!batal) setPengajuanDimuat({ id: pengajuanId, data });
    });
    return () => {
      batal = true;
    };
  }, [pengajuanId]);

  const openStudent = (nim) => (nim === openNim ? loadTranscript(nim) : setSearchParams({ nim }));

  const clearStudent = () => {
    setQuery("");
    setError("");
    if (nimParam) setSearchParams({});
  };

  const seriousWarnings = useMemo(
    () => (transcript?.peringatan || []).filter((w) => w.level === "warning"),
    [transcript],
  );
  const dataWarnings = useMemo(
    () => (transcript?.peringatan || []).filter((w) => !MAPPING_CODES.has(w.code)),
    [transcript],
  );
  // Yang bisa ditindaklanjuti; sisanya hanya catatan tentang data yang sudah dirapikan otomatis
  const perluDicek = dataWarnings.filter((w) => w.level === "warning").length;
  const flaggedCodes = useMemo(
    () => new Set(dataWarnings.filter((w) => w.kode && w.level === "warning").map((w) => w.kode)),
    [dataWarnings],
  );

  const nim = transcript?.mahasiswa.nim;
  const kurikulumCetak = transcript?.kurikulum?.dipakai;
  const loadPreview = useCallback(
    () => generateTranscriptPdf(nim, { tanggalCetak, nomor, kurikulum: kurikulumCetak, pratinjau: true }),
    [nim, tanggalCetak, nomor, kurikulumCetak],
  );

  const download = async () => {
    setDownloading(true);
    const res = await generateTranscriptPdf(nim, { tanggalCetak, nomor, kurikulum: kurikulumCetak });
    setDownloading(false);
    if (res.status === "success") {
      saveBlob(res.blob, res.filename);
      setPreviewOpen(false);
      showToast("PDF transkrip berhasil dibuat", "success");
      loadLogs();
      loadSebelumnya(nim);
    } else {
      showToast(res.message, "error");
    }
  };

  const memuatPengajuan = Boolean(pengajuanId) && pengajuanDimuat?.id !== pengajuanId;
  const pengajuan = pengajuanId && !memuatPengajuan ? pengajuanDimuat.data : null;
  const pengajuanCocok = pengajuan?.type === "Transkrip Nilai" && pengajuan.nim === openNim;
  const modeKirim = pengajuanCocok && BISA_DIKIRIM.has(pengajuan.status);
  const saran = useMemo(() => (transcript ? saranPesan(transcript) : ""), [transcript]);
  // Mengikuti saran (termasuk saat kurikulum diganti) sampai admin mengubahnya sendiri
  const pesan = pesanDiubah ?? saran;

  const kirim = async () => {
    setDownloading(true);
    const res = await sendTranscriptToRequest(pengajuanId, {
      pesan,
      sidik: transcript.sidik,
      tanggalCetak,
      nomor,
      kurikulum: kurikulumCetak,
    });
    setDownloading(false);
    showToast(res.message, res.status === "success" ? "success" : "error");
    if (res.status === "success") return navigate(`/admin/pengajuan/${pengajuanId}`, { replace: true });
    if (res.code === "DATA_BERUBAH") {
      setPreviewOpen(false);
      loadTranscript(nim, { kurikulum: kurikulumCetak });
    }
  };

  const convert = async (note, kode) => {
    const { dipakai } = transcript.kurikulum;
    setConverting(true);
    // Konversi yang sudah ada bisa tertulis sedikit beda dari portal: ubah barisnya, jangan buat baru
    const { sumberKode, sumberNama } = note.konversi || { sumberKode: note.kode, sumberNama: note.nama };
    const res = await saveCourseConversion({ kurikulum: dipakai, sumberKode, sumberNama }, kode);
    if (res.status === "success") {
      await loadTranscript(transcript.mahasiswa.nim, { kurikulum: dipakai });
      showToast(kode === undefined ? `Konversi ${note.nama} dihapus` : `Konversi ${note.nama} disimpan`, "success");
    } else {
      showToast(res.message, "error");
    }
    setConverting(false);
  };

  const m = transcript?.mahasiswa;
  const portal = transcript?.portal;
  const hitung = transcript?.hitung;
  const kurikulum = transcript?.kurikulum;
  // Angka yang tercetak di PDF: hasil konversi bila ada, selain itu portal (hitungan sendiri bila portal kosong)
  const cetak = transcript && {
    ipk: (transcript.ringkasan || portal).ipk ?? hitung.ipk,
    totalSks: (transcript.ringkasan || portal).totalSks ?? hitung.totalSks,
    totalMutu: (transcript.ringkasan || portal).totalMutu ?? hitung.totalMutu,
  };
  const otherWarnings = seriousWarnings.filter((w) => !MAPPING_CODES.has(w.code)).length;
  // Yang sudah sengaja dipilih "di luar kurikulum" tidak perlu ditindaklanjuti lagi
  const unmappedCount = (transcript?.catatan || []).filter((c) => c.status === "luar" && !c.konversi).length;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={FileText}
        title="Transkrip Generator"
        description="Cari mahasiswa berdasarkan NIM atau nama, periksa nilainya, lalu buat transkrip PDF."
        backTo={pengajuanId ? `/admin/pengajuan/${pengajuanId}` : openNim ? "/admin/transkrip" : undefined}
        backLabel={pengajuanId ? "Kembali ke pengajuan" : "Kembali ke pencarian"}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/admin/transkrip/kurikulum">
                <BookOpen className="h-4 w-4" />
                Data kurikulum
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/admin/transkrip/konversi">
                <ArrowRightLeft className="h-4 w-4" />
                Daftar konversi
              </Link>
            </Button>
          </>
        }
      />

      {pengajuanId && !memuatPengajuan && (
        <div
          role="note"
          className={`flex gap-3 rounded-2xl border p-4 text-sm ${
            modeKirim ? "border-[#4318FF]/20 bg-[#4318FF]/5 text-[#2B3674]" : "border-amber-300 bg-amber-50 text-amber-900"
          }`}
        >
          <ClipboardList className={`h-5 w-5 shrink-0 ${modeKirim ? "text-[#4318FF]" : "text-amber-600"}`} />
          <div className="min-w-0">
            <p className="font-bold">
              {modeKirim
                ? `Untuk pengajuan transkrip ${pengajuan.full_name}`
                : pengajuanCocok
                  ? "Pengajuan ini tidak bisa dijawab dari sini"
                  : "Pengajuan tidak cocok dengan mahasiswa ini"}
            </p>
            <p className="break-words">
              {modeKirim
                ? pengajuan.message && `Pesan mahasiswa: ${pengajuan.message}`
                : pengajuanCocok
                  ? "Statusnya sudah selesai atau masih menunggu mahasiswa. Transkrip tetap bisa diunduh."
                  : "Transkrip tetap bisa diunduh, tetapi tidak bisa dikirim ke pengajuannya."}
            </p>
          </div>
        </div>
      )}

      <StudentSearch
        query={query}
        setQuery={setQuery}
        error={error}
        setError={setError}
        loading={loading}
        onSelect={openStudent}
        onClear={clearStudent}
        autoFocus={!openNim}
      />

      {loading && !transcript && (
        <Card>
          <CardContent className="p-6 space-y-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </CardContent>
        </Card>
      )}

      {kurikulum?.perluValidasi && <CurriculumNotice kurikulum={kurikulum.dipakai} />}

      {transcript && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
          <div
            aria-busy={loading}
            className={`xl:col-span-2 min-w-0 space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`}
          >
            <Card>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg font-bold text-[#2B3674]">{m.nama || "-"}</CardTitle>
                    <CardDescription>
                      {m.nim} · {m.prodi || "-"}
                      {m.angkatan ? ` · Angkatan ${m.angkatan}` : ""}
                      {m.status ? ` · ${m.status}` : ""}
                    </CardDescription>
                  </div>
                  <Button variant="outline" size="sm" className="rounded-xl" onClick={() => loadTranscript(m.nim, { refresh: true, kurikulum: kurikulum?.dipakai })} disabled={loading}>
                    <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                    Muat ulang dari portal
                  </Button>
                </div>
                <p className="text-xs text-[#5A6785]">
                  Data diambil {formatDateTime(transcript.sumber?.diambilPada)}
                  {transcript.sumber?.dariCache ? " (cache)" : ""}
                  {transcript.sumber?.basi && (
                    <span className="ml-1 font-semibold text-orange-600">Portal sedang tidak bisa dihubungi, ini data terakhir yang tersimpan.</span>
                  )}
                </p>
                <dl className="flex flex-wrap items-end gap-x-8 gap-y-2 pt-3 text-[#2B3674]">
                  {[
                    ["IPK", fmt2(cetak.ipk)],
                    ["Total SKS", cetak.totalSks ?? "-"],
                    ["Total mutu", fmt2(cetak.totalMutu)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-[#5A6785]">{label}</dt>
                      <dd className="text-2xl font-bold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-[13px] text-[#5A6785]">
                  {transcript.ringkasan
                    ? `Angka setelah disesuaikan dengan kurikulum, ini yang tercetak di PDF. Di portal: IPK ${fmt2(portal.ipk)}, ${portal.totalSks ?? "-"} SKS.`
                    : "Angka dari portal, ini yang tercetak di PDF."}
                </p>
                {kurikulum?.dipetakan && (
                  <div role="tablist" aria-label="Pratinjau transkrip" className="flex gap-1 rounded-xl bg-gray-50 p-1 mt-2">
                    {TABS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={tab === t.id}
                        onClick={() => setTab(t.id)}
                        className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                          tab === t.id ? "bg-white text-[#4318FF] shadow-sm" : "text-[#5A6785] hover:text-[#2B3674]"
                        }`}
                      >
                        {t.id === "kurikulum" ? `${t.label} ${kurikulum.dipakai}` : t.label}
                        {t.id === "kurikulum" && unmappedCount > 0 && (
                          <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                            {unmappedCount}
                            <span className="sr-only sm:not-sr-only"> perlu dikonversi</span>
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </CardHeader>
              {tab === "siakad" && (
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-[#2B3674]">
                      <tr>
                        <th className="px-3 py-2 text-center w-10 hidden sm:table-cell">No</th>
                        <th className="px-3 py-2 text-left">Kode</th>
                        <th className="px-3 py-2 text-left">Mata Kuliah</th>
                        <th className="px-3 py-2 text-center">SKS</th>
                        <th className="px-3 py-2 text-center">Nilai</th>
                        <th className="hidden sm:table-cell px-3 py-2 text-right">Bobot</th>
                        <th className="px-3 py-2 text-right">Mutu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transcript.mataKuliah.map((mk, i) => {
                        const flagged = flaggedCodes.has(mk.kode);
                        return (
                          <tr key={`${mk.kode}-${i}`} className={`border-t border-gray-100 ${flagged ? "bg-amber-50" : ""}`}>
                            <td className="hidden sm:table-cell px-3 py-2 text-center text-gray-500">{i + 1}</td>
                            <td className="px-3 py-2 font-mono text-xs">
                              {mk.kode}
                              {flagged && <AlertTriangle className="inline h-3.5 w-3.5 ml-1 text-amber-500" aria-label="Ada peringatan" />}
                            </td>
                            <td className="px-3 py-2">{mk.nama}</td>
                            <td className="px-3 py-2 text-center">{mk.sks}</td>
                            <td className="px-3 py-2 text-center font-semibold">{mk.huruf || "-"}</td>
                            <td className="hidden sm:table-cell px-3 py-2 text-right">{fmt2(mk.bobot)}</td>
                            <td className="px-3 py-2 text-right">{mk.bobot === null ? "-" : fmt2(mk.sks * mk.bobot)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </CardContent>
              )}
            </Card>
            {dataWarnings.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-bold text-[#2B3674]">
                    {perluDicek > 0 ? `Peringatan data (${perluDicek})` : "Catatan data"}
                  </CardTitle>
                  <CardDescription>
                    {perluDicek > 0
                      ? "Periksa dan perbaiki di portal bila perlu, lalu muat ulang."
                      : "Sudah disesuaikan otomatis, tidak ada yang perlu diperbaiki."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {[...dataWarnings].sort((a, b) => (b.level === "warning") - (a.level === "warning")).map((w, i) => (
                      <li key={i} className="flex gap-2">
                        {w.level === "warning" ? (
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
                        ) : (
                          <Info className="h-4 w-4 shrink-0 text-blue-500 mt-0.5" />
                        )}
                        <span className="text-[#2B3674]">{w.message}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {tab === "kurikulum" && transcript.susunan && (
              <CurriculumNotes transcript={transcript} busy={converting || loading} onConvert={convert} />
            )}
          </div>

          {/* Layar lebar: ikut menempel saat digulir. Layar kecil: di atas tabel, bukan di ujung halaman. */}
          <div className="order-first xl:order-none xl:sticky xl:top-28">
            <Card>
              <CardHeader className="pb-2 space-y-0">
                <CardTitle className="text-base font-bold text-[#2B3674]">Cetak PDF</CardTitle>
                <CardDescription>
                  {m.nama || "-"} · {m.nim}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {kurikulum && (
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                      <p className="text-sm font-semibold text-[#2B3674]">Kurikulum</p>
                      <p className="text-xs text-[#5A6785]">
                        {kurikulum.dipakai === kurikulum.bawaan ? "Sesuai angkatan di NIM" : `Menurut NIM seharusnya ${kurikulum.bawaan}`}
                      </p>
                    </div>
                    <CurriculumToggle
                      className="bg-[#F4F7FE]"
                      options={kurikulum.pilihan}
                      value={kurikulum.dipakai}
                      disabled={loading || converting}
                      onChange={(value) => {
                        if (kurikulum.dipetakan) setTab("kurikulum");
                        loadTranscript(m.nim, { kurikulum: value });
                      }}
                    />
                    {!kurikulum.dipetakan && (
                      <p className="text-xs text-[#5A6785]">
                        Sebaran mata kuliah prodi ini belum tersedia. Semester diambil dari portal.
                      </p>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#2B3674]">Tanggal cetak</p>
                    <DatePicker value={tanggalCetak} onChange={setTanggalCetak} />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="nomor-dokumen" className="text-sm font-semibold text-[#2B3674]">
                      Nomor dokumen (opsional)
                    </label>
                    <Input id="nomor-dokumen" value={nomor} onChange={(e) => setNomor(e.target.value)} maxLength={100} />
                  </div>
                </div>
                {modeKirim && (
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <label htmlFor="pesan-mahasiswa" className="text-sm font-semibold text-[#2B3674]">
                        Pesan untuk mahasiswa
                      </label>
                      {pesanDiubah !== null && pesanDiubah !== saran && (
                        <button type="button" className="text-xs font-semibold text-[#4318FF] hover:underline" onClick={() => setPesanDiubah(null)}>
                          Pakai saran
                        </button>
                      )}
                    </div>
                    <Textarea
                      id="pesan-mahasiswa"
                      rows={adaBedaSks(transcript) ? 9 : 3}
                      maxLength={2000}
                      className="rounded-xl border-gray-200 text-[#2B3674]"
                      value={pesan}
                      onChange={(e) => setPesanDiubah(e.target.value)}
                    />
                    {adaBedaSks(transcript) && (
                      <p className="flex gap-1.5 text-xs text-amber-800">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        SKS transkrip berbeda dari SIAKAD, jadi penjelasannya ditambahkan ke saran pesan.
                      </p>
                    )}
                  </div>
                )}
                {sebelumnya?.nim === m.nim && (
                  <p role="note" className="rounded-xl bg-[#F4F7FE] p-3 text-xs text-[#2B3674]">
                    Transkrip mahasiswa ini sudah pernah dibuat {sebelumnya.total} kali, terakhir{" "}
                    {formatDateTime(sebelumnya.terakhir.created_at)} oleh {sebelumnya.terakhir.admin_name || "-"}.{" "}
                    <Link to={`/admin/transkrip/riwayat?cari=${m.nim}`} className="font-semibold text-[#4318FF] underline">
                      Lihat riwayat
                    </Link>
                  </p>
                )}
                <Button
                  className="w-full"
                  disabled={loading || converting || memuatPengajuan || transcript.mataKuliah.length === 0 || (modeKirim && !pesan.trim())}
                  onClick={() => setPreviewOpen(true)}
                >
                  <Eye className="h-4 w-4" />
                  {modeKirim
                    ? "Pratinjau & kirim"
                    : kurikulum?.dipetakan
                      ? `Pratinjau PDF kurikulum ${kurikulum.dipakai}`
                      : "Pratinjau PDF"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {!transcript && !loading && (
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base font-bold text-[#2B3674] flex items-center gap-2">
              <History className="h-4 w-4" /> Riwayat transkrip
            </CardTitle>
            {logs.length > 0 && (
              <Link to="/admin/transkrip/riwayat" className="text-sm font-semibold text-[#4318FF] hover:underline">
                Lihat semua
              </Link>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {logs.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-[#5A6785]">Belum ada transkrip yang dibuat.</p>
          ) : (
            <TranscriptLogTable logs={logs} />
          )}
        </CardContent>
      </Card>
      )}

      {transcript && (
        <PdfPreviewDialog
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title={`Pratinjau PDF${kurikulumCetak ? ` · Kurikulum ${kurikulumCetak}` : ""}`}
          description={`${m.nama || "-"} · ${m.nim}${modeKirim ? ". Mahasiswa akan diberi tahu dan menerima PDF ini beserta pesanmu." : ""}`}
          action={modeKirim ? KIRIM : undefined}
          loadPdf={loadPreview}
          warnings={[
            unmappedCount > 0 && `${unmappedCount} mata kuliah belum punya tujuan konversi dan dicetak di bagian terpisah.`,
            otherWarnings > 0 && `Ada ${otherWarnings} peringatan data yang sebaiknya diperiksa dulu.`,
          ].filter(Boolean)}
          downloading={downloading}
          onDownload={modeKirim ? kirim : download}
        />
      )}
    </div>
  );
};

export default TranscriptGenerator;
