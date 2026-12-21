import { useCallback, useState } from "react";
import { Link } from "react-router";
import { Download, Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/utils/hooks/useToast";
import { getTranscriptLogPdf, saveBlob } from "@/utils/api/transcript";
import PdfPreviewDialog from "./PdfPreviewDialog";
import { fmt2, formatDateTime } from "./format";

const TIDAK_TERSIMPAN = "Dibuat sebelum isi transkrip ikut disimpan, jadi PDF-nya tidak bisa dibuka lagi";

/** Tabel riwayat transkrip. Lihat dan unduh memakai isi yang tersimpan saat transkrip dibuat. */
const TranscriptLogTable = ({ logs }) => {
  const { showToast } = useToast();
  const [dilihat, setDilihat] = useState(null);
  const [mengunduh, setMengunduh] = useState("");
  const loadPdf = useCallback(() => getTranscriptLogPdf(dilihat), [dilihat]);

  const unduh = async (log) => {
    setMengunduh(log.id);
    const res = await getTranscriptLogPdf(log);
    setMengunduh("");
    if (res.status === "success") saveBlob(res.blob, res.filename);
    else showToast(res.message, "error");
  };

  return (
    <>
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-[#2B3674]">
          <tr>
            <th className="hidden md:table-cell px-4 py-2 text-left">Dibuat</th>
            <th className="px-4 py-2 text-left">Mahasiswa</th>
            <th className="hidden md:table-cell px-4 py-2 text-left">Kurikulum</th>
            <th className="hidden md:table-cell px-4 py-2 text-right">IPK</th>
            <th className="hidden md:table-cell px-4 py-2 text-right">SKS</th>
            <th className="px-4 py-2 text-right">PDF</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((l) => {
            const oleh = (
              <>
                {l.admin_name || "-"}
                {l.request_id ? (
                  <>
                    {" · "}
                    <Link to={`/admin/pengajuan/${l.request_id}`} className="font-semibold text-[#4318FF] hover:underline">
                      Pengajuan
                    </Link>
                  </>
                ) : (
                  l.sumber === "pengajuan" && " · lampiran pengajuan"
                )}
              </>
            );
            return (
              <tr key={l.id} className="border-t border-gray-100 align-top text-[#2B3674]">
                <td className="hidden md:table-cell px-4 py-3">
                  <span className="whitespace-nowrap">{formatDateTime(l.created_at)}</span>
                  <span className="block text-xs text-[#5A6785]">{oleh}</span>
                </td>
                <td className="px-4 py-3">
                  <Link to={`/admin/transkrip?nim=${l.nim}`} className="font-semibold hover:text-[#4318FF]">
                    {l.student_name || "-"}
                  </Link>
                  <span className="block text-xs text-[#5A6785]">
                    {l.nim}
                    {l.nomor ? ` · No. ${l.nomor}` : ""}
                  </span>
                  <span className="mt-1 block text-xs text-[#5A6785] md:hidden">
                    {l.kurikulum ? `Kurikulum ${l.kurikulum} · ` : ""}IPK {fmt2(l.ipk)} · {l.total_sks ?? "-"} SKS
                    <span className="block">
                      {formatDateTime(l.created_at)} oleh {oleh}
                    </span>
                  </span>
                </td>
                <td className="hidden md:table-cell px-4 py-3">{l.kurikulum || "-"}</td>
                <td className="hidden md:table-cell px-4 py-3 text-right tabular-nums">{fmt2(l.ipk)}</td>
                <td className="hidden md:table-cell px-4 py-3 text-right tabular-nums">{l.total_sks ?? "-"}</td>
                <td className="px-4 py-2">
                  {l.bisa_unduh ? (
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        title="Lihat PDF"
                        aria-label={`Lihat PDF ${l.student_name || l.nim}`}
                        onClick={() => setDilihat(l)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        title="Unduh ulang"
                        aria-label={`Unduh ulang PDF ${l.student_name || l.nim}`}
                        disabled={mengunduh === l.id}
                        onClick={() => unduh(l)}
                      >
                        {mengunduh === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                      </Button>
                    </div>
                  ) : (
                    <p className="py-1 text-right text-xs text-[#5A6785]" title={TIDAK_TERSIMPAN}>
                      Tidak tersimpan
                    </p>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <PdfPreviewDialog
        open={Boolean(dilihat)}
        onClose={() => setDilihat(null)}
        title={`Transkrip ${formatDateTime(dilihat?.created_at)}${dilihat?.kurikulum ? ` · Kurikulum ${dilihat.kurikulum}` : ""}`}
        description={`${dilihat?.student_name || "-"} · ${dilihat?.nim}`}
        loadPdf={loadPdf}
        downloading={Boolean(mengunduh)}
        onDownload={(pdf) => saveBlob(pdf.blob, pdf.filename)}
      />
    </>
  );
};

export default TranscriptLogTable;
