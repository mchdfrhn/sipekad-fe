import { useEffect, useState } from "react";
import { AlertTriangle, Download, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { generateTranscriptPdf } from "@/utils/api/transcript";

// Browser ponsel umumnya tidak bisa menampilkan PDF di dalam halaman
const bisaTampil = () => navigator.pdfViewerEnabled !== false;

/** Isi terpisah supaya pratinjau dibuat ulang setiap kali jendela dibuka. */
const PreviewBody = ({ nim, options, warnings, downloading, onDownload, onClose }) => {
  const { tanggalCetak, nomor, kurikulum } = options;
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let batal = false;
    let blobUrl = "";
    setError("");
    generateTranscriptPdf(nim, { tanggalCetak, nomor, kurikulum, pratinjau: true }).then((res) => {
      if (batal) return;
      if (res.status !== "success") return setError(res.message);
      blobUrl = URL.createObjectURL(res.blob);
      setUrl(blobUrl);
    });
    return () => {
      batal = true;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [nim, tanggalCetak, nomor, kurikulum, attempt]);

  return (
    <>
      {warnings.length > 0 && (
        <div role="note" className="flex gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            {warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
          </div>
        </div>
      )}

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
        {error ? (
          <div role="alert" className="space-y-3 p-6 text-center text-sm text-[#2B3674]">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>
              <RefreshCw className="h-4 w-4" />
              Coba lagi
            </Button>
          </div>
        ) : !url ? (
          <p role="status" className="flex items-center gap-2 text-sm text-[#5A6785]">
            <Loader2 className="h-4 w-4 animate-spin" />
            Menyiapkan pratinjau...
          </p>
        ) : bisaTampil() ? (
          <iframe title="Pratinjau PDF transkrip" src={`${url}#toolbar=0&navpanes=0&view=FitH`} className="h-full w-full" />
        ) : (
          <div className="space-y-3 p-6 text-center text-sm text-[#2B3674]">
            <p>Browser ini tidak bisa menampilkan PDF di dalam halaman.</p>
            <Button asChild variant="outline" size="sm">
              <a href={url} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" />
                Buka pratinjau
              </a>
            </Button>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Kembali
        </Button>
        <Button disabled={!url || downloading} onClick={onDownload}>
          {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {downloading ? "Membuat PDF..." : "Unduh PDF"}
        </Button>
      </div>
    </>
  );
};

/** Pratinjau PDF sebelum diunduh. Pratinjau tidak tercatat di Riwayat transkrip, unduhan tercatat. */
const PdfPreviewDialog = ({ open, onClose, mahasiswa, ...body }) => (
  <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogContent className="flex h-[92dvh] w-[calc(100vw-1.5rem)] max-w-4xl flex-col gap-3 rounded-[20px] p-4 sm:p-5">
      <div className="space-y-1 pr-8">
        <DialogTitle className="text-base font-bold text-[#2B3674]">
          Pratinjau PDF{body.options.kurikulum ? ` · Kurikulum ${body.options.kurikulum}` : ""}
        </DialogTitle>
        <DialogDescription className="text-[#5A6785]">
          {mahasiswa.nama || "-"} · {mahasiswa.nim}
        </DialogDescription>
      </div>
      <PreviewBody nim={mahasiswa.nim} onClose={onClose} {...body} />
    </DialogContent>
  </Dialog>
);

export default PdfPreviewDialog;
