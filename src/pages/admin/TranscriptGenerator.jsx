import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { format } from "date-fns";
import { FileText, Search, RefreshCw, Download, AlertTriangle, Info, Loader2, History, ArrowRightLeft } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/Loading";
import DatePicker from "@/components/ui/DatePicker";
import CustomSelect from "@/components/ui/CustomSelect";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import CurriculumNotes from "@/components/admin/transcript/CurriculumNotes";
import CurriculumPreview from "@/components/admin/transcript/CurriculumPreview";
import { useToast } from "@/utils/hooks/useToast";
import {
  searchTranscriptStudents,
  getTranscript,
  generateTranscriptPdf,
  getTranscriptLogs,
  saveCourseConversion,
  saveBlob,
} from "@/utils/api/transcript";

const NIM_PATTERN = /^\d{8,15}$/;
const TABS = [
  { id: "siakad", label: "Data SIAKAD" },
  { id: "kurikulum", label: "Versi Kurikulum" },
];
// Ditampilkan di Catatan mata kuliah, jadi tidak diulang di kartu Peringatan data
const MAPPING_CODES = new Set(["OUTSIDE_CURRICULUM", "CURRICULUM_MAPPED"]);
const fmt2 = (n) => (n === null || n === undefined ? "-" : Number(n).toFixed(2));
const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "-";

const TranscriptGenerator = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("nim") || "");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [transcript, setTranscript] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tanggalCetak, setTanggalCetak] = useState(format(new Date(), "yyyy-MM-dd"));
  const [nomor, setNomor] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [tab, setTab] = useState("siakad");
  const [converting, setConverting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [logs, setLogs] = useState([]);
  const debounceRef = useRef(null);
  const searchSeq = useRef(0);

  const loadLogs = useCallback(async () => {
    const res = await getTranscriptLogs(10);
    if (res.status === "success") setLogs(res.data);
  }, []);

  const loadTranscript = useCallback(
    async (nim, { refresh = false, kurikulum } = {}) => {
      // Muat ulang atau ganti kurikulum: data lama tetap tampil sampai yang baru datang
      const keep = refresh || Boolean(kurikulum);
      setShowSuggestions(false);
      setLoading(true);
      setError("");
      if (!keep) setTab("siakad");
      if (!keep) setTranscript(null);
      const res = await getTranscript(nim, { refresh, kurikulum });
      if (res.status === "success") {
        setTranscript(res.data);
        setSearchParams({ nim }, { replace: true });
      } else {
        setError(res.message);
        if (!keep) setTranscript(null);
      }
      setLoading(false);
    },
    [setSearchParams],
  );

  // Muat otomatis bila dibuka dengan ?nim=
  useEffect(() => {
    const nim = searchParams.get("nim");
    if (nim && NIM_PATTERN.test(nim)) loadTranscript(nim);
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Cari mahasiswa (NIM sebagian atau nama) dan tampilkan daftar hasilnya. */
  const runSearch = async (q, { fromSubmit = false } = {}) => {
    const seq = ++searchSeq.current;
    setSearching(true);
    const res = await searchTranscriptStudents(q);
    if (seq !== searchSeq.current) return null;
    setSearching(false);
    if (res.status !== "success") {
      setSuggestions([]);
      setShowSuggestions(false);
      setError(res.message);
      return null;
    }
    setError("");
    setSuggestions(res.data);
    setShowSuggestions(true);
    if (fromSubmit && res.data.length === 0) {
      setError(`Tidak ada mahasiswa dengan NIM atau nama "${q}".`);
    }
    return res.data;
  };

  const onQueryChange = (value) => {
    setQuery(value);
    clearTimeout(debounceRef.current);
    const q = value.trim();
    if (q.length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    debounceRef.current = setTimeout(() => runSearch(q), 400);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    clearTimeout(debounceRef.current);
    const q = query.trim();
    if (NIM_PATTERN.test(q)) {
      loadTranscript(q);
      return;
    }
    if (q.length < 3) {
      setError("Ketik minimal 3 huruf nama atau NIM lengkap (8-15 digit).");
      return;
    }
    const results = await runSearch(q, { fromSubmit: true });
    if (results?.length === 1) {
      setQuery(results[0].nim);
      loadTranscript(results[0].nim);
    }
  };

  const seriousWarnings = useMemo(
    () => (transcript?.peringatan || []).filter((w) => w.level === "warning"),
    [transcript],
  );
  const dataWarnings = useMemo(
    () => (transcript?.peringatan || []).filter((w) => !MAPPING_CODES.has(w.code)),
    [transcript],
  );
  const flaggedCodes = useMemo(() => new Set(dataWarnings.filter((w) => w.kode).map((w) => w.kode)), [dataWarnings]);

  const download = async () => {
    setConfirmOpen(false);
    setDownloading(true);
    const res = await generateTranscriptPdf(transcript.mahasiswa.nim, {
      tanggalCetak,
      nomor,
      kurikulum: transcript.kurikulum?.dipakai,
    });
    setDownloading(false);
    if (res.status === "success") {
      saveBlob(res.blob, res.filename);
      showToast("PDF transkrip berhasil dibuat", "success");
      loadLogs();
    } else {
      showToast(res.message, "error");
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
      showToast(res.message, "success");
    } else {
      showToast(res.message, "error");
    }
    setConverting(false);
  };

  const m = transcript?.mahasiswa;
  const portal = transcript?.portal;
  const hitung = transcript?.hitung;
  const kurikulum = transcript?.kurikulum;
  const outsideCount = transcript?.luar?.length || 0;
  // Yang sudah sengaja dipilih "di luar kurikulum" tidak perlu ditindaklanjuti lagi
  const unmappedCount = (transcript?.catatan || []).filter((c) => c.status === "luar" && !c.konversi).length;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={FileText}
        title="Transkrip Generator"
        description="Cari mahasiswa berdasarkan NIM atau nama, periksa data nilai dari SIAKAD, sesuaikan dengan kurikulum, lalu buat transkrip PDF."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin/transkrip/konversi">
              <ArrowRightLeft className="h-4 w-4 mr-2" />
              Daftar konversi
            </Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4 sm:p-6">
          <form onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onFocus={() => suggestions.length && setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                placeholder="Ketik NIM atau nama mahasiswa, lalu Enter"
                className="pl-9"
                aria-label="NIM atau nama mahasiswa"
                autoComplete="off"
              />
              {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />}
              {showSuggestions && (
                <div className="absolute z-20 mt-1 w-full max-h-72 overflow-auto rounded-xl border border-gray-100 bg-white shadow-lg">
                  {suggestions.length > 0 && (
                    <p className="px-4 py-2 text-xs text-[#718096] border-b border-gray-50">
                      {suggestions.length >= 50 ? "50 hasil pertama, perjelas kata kunci" : `${suggestions.length} mahasiswa ditemukan`}
                    </p>
                  )}
                  {suggestions.length === 0 ? (
                    <p className="px-4 py-3 text-sm text-gray-500">Tidak ada mahasiswa yang cocok.</p>
                  ) : (
                    suggestions.map((s) => (
                      <button
                        type="button"
                        key={s.nim}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setQuery(s.nim);
                          loadTranscript(s.nim);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#4318FF]/5 border-b border-gray-50 last:border-0"
                      >
                        <span className="font-semibold text-[#2B3674]">{s.nama}</span>
                        <span className="block text-xs text-[#718096]">
                          {s.nim} · {s.prodi} · Angkatan {s.angkatan} · {s.status}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            <Button type="submit" disabled={loading || searching}>
              {loading || searching ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
              Cari
            </Button>
          </form>
          {error && (
            <div className="mt-3 text-sm bg-red-50 text-red-600 p-3 rounded-lg border border-red-100 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}
        </CardContent>
      </Card>

      {loading && !transcript && (
        <Card>
          <CardContent className="p-6 space-y-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </CardContent>
        </Card>
      )}

      {transcript && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 space-y-4">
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
                  <Button variant="outline" size="sm" onClick={() => loadTranscript(m.nim, { refresh: true, kurikulum: kurikulum?.dipakai })} disabled={loading}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                    Muat ulang dari portal
                  </Button>
                </div>
                <p className="text-xs text-[#718096]">
                  Data diambil {formatDateTime(transcript.sumber?.diambilPada)}
                  {transcript.sumber?.dariCache ? " (cache)" : ""}
                  {transcript.sumber?.basi && (
                    <span className="ml-1 font-semibold text-orange-600">Portal sedang tidak bisa dihubungi, ini data terakhir yang tersimpan.</span>
                  )}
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
                          tab === t.id ? "bg-white text-[#4318FF] shadow-sm" : "text-[#718096] hover:text-[#2B3674]"
                        }`}
                      >
                        {t.id === "kurikulum" ? `${t.label} ${kurikulum.dipakai}` : t.label}
                        {t.id === "kurikulum" && unmappedCount > 0 && (
                          <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                            {unmappedCount} perlu dikonversi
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
                        <th className="px-3 py-2 text-center w-10">No</th>
                        <th className="px-3 py-2 text-left">Kode</th>
                        <th className="px-3 py-2 text-left">Mata Kuliah</th>
                        <th className="px-3 py-2 text-center">SKS</th>
                        <th className="px-3 py-2 text-center">Huruf</th>
                        <th className="px-3 py-2 text-right">Bobot</th>
                        <th className="px-3 py-2 text-right">Mutu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transcript.mataKuliah.map((mk, i) => {
                        const flagged = flaggedCodes.has(mk.kode);
                        return (
                          <tr key={`${mk.kode}-${i}`} className={`border-t border-gray-100 ${flagged ? "bg-amber-50" : ""}`}>
                            <td className="px-3 py-2 text-center text-gray-500">{i + 1}</td>
                            <td className="px-3 py-2 font-mono text-xs">
                              {mk.kode}
                              {flagged && <AlertTriangle className="inline h-3.5 w-3.5 ml-1 text-amber-500" aria-label="Ada peringatan" />}
                            </td>
                            <td className="px-3 py-2">{mk.nama}</td>
                            <td className="px-3 py-2 text-center">{mk.sks}</td>
                            <td className="px-3 py-2 text-center font-semibold">{mk.huruf || "-"}</td>
                            <td className="px-3 py-2 text-right">{fmt2(mk.bobot)}</td>
                            <td className="px-3 py-2 text-right">{mk.bobot === null ? "-" : fmt2(mk.sks * mk.bobot)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </CardContent>
              )}
            </Card>
            {tab === "kurikulum" && transcript.susunan && (
              <>
                <CurriculumNotes transcript={transcript} busy={converting || loading} onConvert={convert} />
                <CurriculumPreview transcript={transcript} />
              </>
            )}
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold text-[#2B3674]">Ringkasan</CardTitle>
              </CardHeader>
              <CardContent>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[#718096] text-xs">
                      <th className="text-left font-medium pb-1"></th>
                      <th className="text-right font-medium pb-1">Portal</th>
                      <th className="text-right font-medium pb-1">Hitung ulang</th>
                    </tr>
                  </thead>
                  <tbody className="text-[#2B3674]">
                    <tr>
                      <td className="py-1">Jumlah SKS</td>
                      <td className="text-right font-semibold">{portal.totalSks ?? "-"}</td>
                      <td className="text-right">{hitung.totalSks}</td>
                    </tr>
                    <tr>
                      <td className="py-1">Jumlah Mutu</td>
                      <td className="text-right font-semibold">{fmt2(portal.totalMutu)}</td>
                      <td className="text-right">{fmt2(hitung.totalMutu)}</td>
                    </tr>
                    <tr>
                      <td className="py-1">IPK</td>
                      <td className="text-right font-bold text-lg">{fmt2(portal.ipk)}</td>
                      <td className="text-right">{fmt2(hitung.ipk)}</td>
                    </tr>
                  </tbody>
                </table>
                {transcript.ringkasan ? (
                  <div className="mt-3 rounded-lg bg-[#4318FF]/5 p-3 text-sm text-[#2B3674]">
                    <p className="font-semibold">
                      Setelah konversi: {transcript.ringkasan.totalSks} SKS, IPK {fmt2(transcript.ringkasan.ipk)}
                    </p>
                    <p className="text-xs text-[#718096]">PDF memakai angka setelah konversi, bukan angka portal.</p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#718096]">PDF memakai angka dari portal.</p>
                )}
              </CardContent>
            </Card>

            {dataWarnings.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-bold text-[#2B3674]">
                    Peringatan data ({dataWarnings.length})
                  </CardTitle>
                  <CardDescription>Periksa dan perbaiki di portal bila perlu, lalu muat ulang.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {dataWarnings.map((w, i) => (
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

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold text-[#2B3674]">Cetak PDF</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {kurikulum && (
                  <div className={`space-y-1 ${loading ? "pointer-events-none opacity-60" : ""}`}>
                    <label className="text-sm font-semibold text-[#2B3674]">Kurikulum</label>
                    <CustomSelect
                      value={kurikulum.dipakai}
                      onChange={(value) => {
                        setTab("kurikulum");
                        loadTranscript(m.nim, { kurikulum: value });
                      }}
                      options={kurikulum.pilihan.map((k) => ({
                        value: k,
                        label: k === kurikulum.bawaan ? `${k} (sesuai NIM)` : k,
                      }))}
                    />
                    {!kurikulum.dipetakan && (
                      <p className="text-xs text-[#718096]">
                        Sebaran mata kuliah prodi ini belum tersedia. Semester diambil dari portal.
                      </p>
                    )}
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-[#2B3674]">Tanggal cetak</label>
                  <DatePicker value={tanggalCetak} onChange={setTanggalCetak} />
                </div>
                <div className="space-y-1">
                  <label htmlFor="nomor-dokumen" className="text-sm font-semibold text-[#2B3674]">
                    Nomor dokumen (opsional)
                  </label>
                  <Input id="nomor-dokumen" value={nomor} onChange={(e) => setNomor(e.target.value)} maxLength={100} />
                </div>
                <Button
                  className="w-full"
                  disabled={downloading || loading || converting || transcript.mataKuliah.length === 0}
                  onClick={() => (seriousWarnings.length ? setConfirmOpen(true) : download())}
                >
                  {downloading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                  {kurikulum?.dipetakan ? `Buat PDF kurikulum ${kurikulum.dipakai}` : "Buat PDF"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold text-[#2B3674] flex items-center gap-2">
            <History className="h-4 w-4" /> Riwayat transkrip
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {logs.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-[#718096]">Belum ada transkrip yang dibuat.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-[#2B3674]">
                <tr>
                  <th className="px-4 py-2 text-left">Waktu</th>
                  <th className="px-4 py-2 text-left">Mahasiswa</th>
                  <th className="px-4 py-2 text-right">IPK</th>
                  <th className="px-4 py-2 text-center">Peringatan</th>
                  <th className="px-4 py-2 text-left">Dibuat oleh</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-t border-gray-100">
                    <td className="px-4 py-2 whitespace-nowrap">{formatDateTime(l.created_at)}</td>
                    <td className="px-4 py-2">
                      <button type="button" className="text-left hover:text-[#4318FF]" onClick={() => { setQuery(l.nim); loadTranscript(l.nim); }}>
                        <span className="font-semibold">{l.student_name || "-"}</span>
                        <span className="block text-xs text-[#718096]">{l.nim}</span>
                      </button>
                    </td>
                    <td className="px-4 py-2 text-right">{fmt2(l.ipk)}</td>
                    <td className="px-4 py-2 text-center">{l.warning_count}</td>
                    <td className="px-4 py-2">{l.admin_name || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={download}
        title="Ada peringatan data"
        description={
          (outsideCount > 0
            ? `${outsideCount} mata kuliah belum masuk kurikulum ${kurikulum.dipakai} dan akan dicetak di bagian terpisah. `
            : "") + `Total peringatan: ${seriousWarnings.length}. PDF memakai angka ${transcript?.ringkasan ? "setelah konversi" : "dari portal"}. Lanjutkan membuat PDF?`
        }
        confirmText="Ya, buat PDF"
        variant="primary"
      />
    </div>
  );
};

export default TranscriptGenerator;
