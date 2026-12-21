import { useEffect, useRef, useState } from "react";
import { History, Search, X } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/Loading";
import ButtonPagination from "@/components/ui/ButtonPagination";
import DatePicker from "@/components/ui/DatePicker";
import TranscriptLogTable from "@/components/admin/transcript/TranscriptLogTable";
import { getTranscriptLogs } from "@/utils/api/transcript";
import useListParams from "@/utils/hooks/useListParams";

const KURIKULUM = ["2018", "2022", "2024"];
const PER_HALAMAN = 20;

const TranscriptHistory = () => {
  // Filter disimpan di URL supaya tetap ada saat kembali dari halaman mahasiswa
  const { params, page, setFilter, goToPage, clearFilters } = useListParams();
  const q = params.get("cari") || "";
  const kurikulum = params.get("kurikulum") || "";
  const dari = params.get("dari") || "";
  const sampai = params.get("sampai") || "";
  const [ketik, setKetik] = useState(q);
  const [hasil, setHasil] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const listRef = useRef(null);

  useEffect(() => setKetik(q), [q]);

  useEffect(() => {
    if (ketik.trim() === q) return;
    const t = setTimeout(() => setFilter("cari", ketik.trim()), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ketik]);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    getTranscriptLogs({ page, limit: PER_HALAMAN, q, kurikulum, dari, sampai }).then((res) => {
      if (batal) return;
      setLoading(false);
      if (res.status !== "success") return setError(res.message);
      setError("");
      const totalPage = Math.ceil(res.total / PER_HALAMAN);
      if (page > 1 && page > totalPage) return goToPage(totalPage, { replace: true });
      setHasil({ logs: res.data, total: res.total });
    });
    return () => {
      batal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, q, kurikulum, dari, sampai]);

  const adaFilter = Boolean(q || kurikulum || dari || sampai);

  return (
    <div className="space-y-4">
      <PageHeader
        icon={History}
        title="Riwayat Transkrip"
        description="Semua transkrip yang pernah dibuat. PDF di sini isinya sama seperti saat dibuat."
        backTo="/admin/transkrip"
        backLabel="Transkrip Generator"
      />

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_auto] xl:items-end">
          <div className="space-y-1">
            <label htmlFor="riwayat-cari" className="text-sm font-semibold text-[#2B3674]">
              Nama atau NIM
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#5A6785]" />
              <Input id="riwayat-cari" className="pl-9" maxLength={60} value={ketik} onChange={(e) => setKetik(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="riwayat-kurikulum" className="text-sm font-semibold text-[#2B3674]">
              Kurikulum
            </label>
            <select
              id="riwayat-kurikulum"
              value={kurikulum}
              onChange={(e) => setFilter("kurikulum", e.target.value)}
              className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-[#2B3674] outline-none focus:ring-2 focus:ring-[#4318FF]"
            >
              <option value="">Semua</option>
              {KURIKULUM.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#2B3674]">Dibuat dari</p>
            <DatePicker clearable value={dari} onChange={(v) => setFilter("dari", v)} />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#2B3674]">Sampai</p>
            <DatePicker clearable value={sampai} onChange={(v) => setFilter("sampai", v)} />
          </div>
          <Button
            variant="outline"
            className="h-11"
            disabled={!adaFilter && !ketik}
            onClick={() => {
              setKetik("");
              clearFilters();
            }}
          >
            <X className="h-4 w-4" />
            Hapus filter
          </Button>
        </CardContent>
      </Card>

      {error && (
        <p role="alert" className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <Card ref={listRef} className="scroll-mt-24 overflow-hidden">
        <CardContent className="p-0" aria-busy={loading}>
          {!hasil ? (
            !error && (
              <div className="space-y-3 p-6">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            )
          ) : (
            <>
              <div className={`transition-opacity ${loading ? "opacity-50" : ""}`}>
                {hasil.logs.length > 0 ? (
                  <TranscriptLogTable logs={hasil.logs} />
                ) : (
                  <p role="status" className="p-6 text-sm text-[#5A6785]">
                    {adaFilter ? "Tidak ada transkrip yang cocok dengan filter ini." : "Belum ada transkrip yang dibuat."}
                  </p>
                )}
              </div>
              <ButtonPagination
                page={page}
                limit={PER_HALAMAN}
                totalData={hasil.total}
                itemLabel="transkrip"
                loading={loading}
                onPageChange={goToPage}
                scrollTargetRef={listRef}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TranscriptHistory;
