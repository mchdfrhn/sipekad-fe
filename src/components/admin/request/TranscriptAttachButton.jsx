import { useState } from "react";
import { Link } from "react-router";
import { FileText, Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/utils/hooks/useToast";
import { getTranscript, generateTranscriptPdf } from "@/utils/api/transcript";

/**
 * Untuk pengajuan "Transkrip Nilai": buat PDF transkrip dari portal akademik
 * memakai NIM pemohon, lalu pasang sebagai lampiran balasan (setFile).
 */
const TranscriptAttachButton = ({ nim, setFile }) => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [warningCount, setWarningCount] = useState(null);

  if (!nim) return null;

  const generate = async () => {
    setLoading(true);
    const preview = await getTranscript(nim);
    if (preview.status !== "success") {
      setLoading(false);
      showToast(preview.message, "error");
      return;
    }
    const pdf = await generateTranscriptPdf(nim, { sumber: "pengajuan" });
    setLoading(false);
    if (pdf.status !== "success") {
      showToast(pdf.message, "error");
      return;
    }
    setFile(new File([pdf.blob], pdf.filename, { type: "application/pdf" }));
    setWarningCount(preview.data.peringatan.filter((w) => w.level === "warning").length);
    showToast("Transkrip dari portal dipasang sebagai lampiran", "success");
  };

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        className="w-full justify-start gap-2 rounded-xl font-bold text-[#4318FF] border-[#4318FF]/30"
        disabled={loading}
        onClick={generate}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
        Buat transkrip dari portal
      </Button>
      {warningCount > 0 && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg p-2 flex gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>
            Ada {warningCount} peringatan data.{" "}
            <Link to={`/admin/transkrip?nim=${nim}`} target="_blank" className="underline font-semibold">
              Periksa pratinjau
            </Link>
          </span>
        </p>
      )}
    </div>
  );
};

export default TranscriptAttachButton;
