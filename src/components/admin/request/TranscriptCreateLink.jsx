import { Link } from "react-router";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Buka Transkrip Generator untuk pengajuan ini; hasilnya dikirim langsung dari sana. */
const TranscriptCreateLink = ({ requestId, nim }) =>
  nim && (
    <div className="space-y-1.5">
      <Button asChild className="w-full justify-start gap-2 rounded-xl font-bold">
        <Link to={`/admin/transkrip?nim=${encodeURIComponent(nim)}&pengajuan=${encodeURIComponent(requestId)}`}>
          <FileText className="h-4 w-4" />
          Buat transkrip
        </Link>
      </Button>
      <p className="text-xs text-[#5A6785]">Periksa nilainya di Transkrip Generator, lalu kirim langsung ke pengajuan ini.</p>
    </div>
  );

export default TranscriptCreateLink;
