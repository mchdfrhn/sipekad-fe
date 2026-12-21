import { useState, useEffect, useCallback } from "react";
import { useLocation, useParams } from "react-router";
import {
  X,
  FileText,
  Calendar,
  MessageSquare,
  Download,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Search,
  Wrench,
  Upload,
  Loader2,
} from "lucide-react";
import { STATUS_LABEL_USER } from "../../utils/constant";
import IframeRequest from "../admin/request/IframeRequest";
import { getRequestDetail, reviseRequest } from "../../utils/api/request";
import { uploadPdf } from "../../utils/api/uploadPdf";
import { getSignedUrl } from "../../utils/api/storage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LoadingOverlay } from "@/components/ui/Loading";
import { useToast } from "@/utils/hooks/useToast";
import { motion as Motion } from "motion/react";
import PageHeader from "@/components/ui/PageHeader";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { cancelRegistration } from "@/utils/api/event";
import RequirementChecklist from "../event/RequirementChecklist";
import ScheduleCard from "../event/ScheduleCard";
import { formatDate } from "@/utils/eventConstants";

const CANCELABLE = ["submitted", "pending", "reviewing", "processing", "revision_required"];

const EventSection = ({ data, onChanged }) => {
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [canceling, setCanceling] = useState(false);

  const cancel = async () => {
    setCanceling(true);
    const res = await cancelRegistration(data.id);
    setCanceling(false);
    if (res.status === "success") {
      showToast("Pendaftaran dibatalkan", "success");
      onChanged();
    } else {
      showToast(res.message, "error");
    }
  };

  return (
    <div className="space-y-6">
      {data.event_period && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 text-sm text-[#2B3674]">
          <div>
            <p className="font-bold">{data.event_period.name}</p>
            <p className="text-xs text-gray-500 mt-1">
              Pendaftaran ditutup {formatDate(data.event_period.registration_end)}
            </p>
          </div>
          {CANCELABLE.includes(data.status) && (
            <Button
              type="button"
              size="sm"
              disabled={canceling}
              onClick={() => setConfirmOpen(true)}
              className="rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold"
            >
              {canceling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5 mr-1" />}
              Batalkan Pendaftaran
            </Button>
          )}
        </div>
      )}
      {data.status === "canceled" && (
        <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
          <XCircle className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
          <p className="text-sm font-bold text-gray-600">
            Pendaftaran ini sudah dibatalkan. Anda dapat mendaftar lagi melalui menu Seminar & Sidang.
          </p>
        </div>
      )}
      {data.status === "revision_required" && (
        <div className="flex items-start gap-3 p-4 bg-orange-50 rounded-2xl border border-orange-100">
          <AlertCircle className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-orange-700">Ada persyaratan yang perlu diperbaiki</p>
            <p className="text-xs text-orange-600 mt-0.5">Unggah ulang berkas yang ditandai "Perlu revisi" sesuai catatan admin.</p>
          </div>
        </div>
      )}
      {data.status === "processing" && !data.schedule && (
        <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-2xl border border-blue-100">
          <CheckCircle2 className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
          <p className="text-sm font-bold text-blue-700">Persyaratan lengkap. Menunggu admin menetapkan jadwal.</p>
        </div>
      )}
      <ScheduleCard schedule={data.schedule} />
      <RequirementChecklist
        items={data.requirement_items || []}
        mode="user"
        requestStatus={data.status}
        onChanged={onChanged}
      />
      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={cancel}
        title="Batalkan pendaftaran?"
        description="Kuota Anda di gelombang ini akan dilepas dan berkas yang sudah diunggah tidak lagi diproses. Anda dapat mendaftar ulang selama pendaftaran masih dibuka."
        confirmText="Ya, batalkan"
        cancelText="Tidak"
      />
    </div>
  );
};

const RequestDetailUser = () => {
  const { showToast } = useToast();
  const [responses, setResponse] = useState([]);
  const [data, setData] = useState(null);
  const [showFrameResponse, setShowFrameResponse] = useState(false);
  const [showFrameRequest, setShowFrameRequest] = useState(false);
  const [selectedResponseUrl, setSelectedResponseUrl] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [revisionMessage, setRevisionMessage] = useState("");
  const [revisionFile, setRevisionFile] = useState(null);
  const [isSubmittingRevision, setIsSubmittingRevision] = useState(false);
  const { id } = useParams();
  const location = useLocation();
  const isEvent = Boolean(data?.event_period_id);

  const getRequestDetailForUser = useCallback(async () => {
    setIsLoading(true);
    try {
      await getRequestDetail(id, setData, setResponse);
    } catch {
      // Ignore request detail fetch failure
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    getRequestDetailForUser();
  }, [getRequestDetailForUser]);

  const handleDownload = async () => {
    if (!data?.url) return;
    const signed = await getSignedUrl(data.url);
    const link = document.createElement("a");
    link.href = signed;
    link.download = `${data.full_name || "berkas"}-${data.queue || "request"}.pdf`;
    link.target = "_blank";
    link.click();
  };

  const response = responses[responses.length - 1]; // latest untuk status badge

  const handleSubmitRevision = async (event) => {
    event.preventDefault();

    if (!revisionMessage.trim()) {
      showToast("Keterangan revisi harus diisi", "error");
      return;
    }

    if (!revisionFile) {
      showToast("File revisi harus diupload", "error");
      return;
    }

    const token = localStorage.getItem("tokenKey");
    setIsSubmittingRevision(true);
    try {
      const uploadResult = await uploadPdf(revisionFile, id, token, "upload-request");
      if (uploadResult?.status !== "success") {
        showToast("Gagal mengupload file revisi", "error");
        return;
      }

      const result = await reviseRequest(id, revisionMessage.trim());
      if (result.status === "success") {
        showToast("Revisi berhasil dikirim", "success");
        setRevisionMessage("");
        setRevisionFile(null);
        await getRequestDetailForUser();
      } else {
        showToast(result.message || "Gagal mengirim revisi", "error");
      }
    } finally {
      setIsSubmittingRevision(false);
    }
  };

  const getStatusBadge = (status) => {
    const configs = {
      submitted: { icon: Clock, cls: "bg-blue-50 text-blue-600 ring-blue-600/10" },
      pending:   { icon: Clock, cls: "bg-blue-50 text-blue-600 ring-blue-600/10" },
      reviewing: { icon: Search, cls: "bg-purple-50 text-purple-600 ring-purple-600/10" },
      processing: { icon: Wrench, cls: "bg-teal-50 text-teal-600 ring-teal-600/10" },
      revision_required: { icon: AlertCircle, cls: "bg-orange-50 text-orange-600 ring-orange-600/10" },
      rejected:  { icon: XCircle, cls: "bg-red-50 text-red-600 ring-red-600/10" },
      canceled:  { icon: XCircle, cls: "bg-red-50 text-red-600 ring-red-600/10" },
      completed: { icon: CheckCircle2, cls: "bg-green-50 text-green-600 ring-green-600/10" },
    };
    const cfg = configs[status] || { icon: Clock, cls: "bg-gray-50 text-gray-600 ring-gray-600/10" };
    const Icon = cfg.icon;
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ring-1 ring-inset ${cfg.cls}`}>
        <Icon className="h-3.5 w-3.5" />
        {STATUS_LABEL_USER[status] || status}
      </span>
    );
  };

  return (
    <div className="space-y-6 relative min-h-[400px]">
      {isLoading && <LoadingOverlay />}

      <PageHeader
        backTo={location.state?.backTo || "/dashboard"}
        backLabel="Kembali ke Dashboard"
        icon={FileText}
        title="Detail Pengajuan"
        description="Pantau status, persyaratan, dan tanggapan admin untuk pengajuan ini."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Content - Pengajuan */}
        <div className="lg:col-span-8 space-y-6">
          <Card className="border-none shadow-xl shadow-shadow-500/10 rounded-[20px] bg-white overflow-hidden">
            <CardHeader className="border-b border-gray-50 pb-6">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold text-[#2B3674] flex items-center gap-2">
                  <FileText className="h-5 w-5 text-[#4318FF]" />
                  Informasi Pengajuan
                </CardTitle>
                {data && getStatusBadge(data.status)}
              </div>
            </CardHeader>
            <CardContent className="pt-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <Calendar className="h-3 w-3" /> Tanggal Pengajuan
                  </p>
                  <p className="text-base font-bold text-[#2B3674]">
                    {data?.created_at
                      ? new Date(data.created_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                      : "-"}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <MessageSquare className="h-3 w-3" /> Jenis Pengajuan
                  </p>
                  <p className="text-base font-bold text-[#2B3674]">
                    {data?.type || "-"}
                  </p>
                </div>

                {data?.type?.toLowerCase() === "pengunduran diri" && (
                  <div className="space-y-1 md:col-span-2">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                      <FileText className="h-3 w-3" /> Surat Keterangan Balasan
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                          data?.needs_statement_letter
                            ? "bg-blue-100 text-blue-700 border border-blue-200"
                            : "bg-gray-100 text-gray-600 border border-gray-200"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            data?.needs_statement_letter ? "bg-blue-600" : "bg-gray-400"
                          }`}
                        />
                        {data?.needs_statement_letter
                          ? "Perlu Surat Keterangan Balasan"
                          : "Tanpa Surat Balasan"}
                      </span>
                      <span className="text-xs text-gray-500">
                        {data?.needs_statement_letter
                          ? "(Menunggu admin melampirkan berkas surat keterangan resmi)"
                          : "(Pengajuan pengunduran diri tanpa permintaan surat balasan)"}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {isEvent && (
                <EventSection data={data} onChanged={getRequestDetailForUser} />
              )}

              {!isEvent && data?.status === "revision_required" && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 bg-orange-50 rounded-2xl border border-orange-100">
                    <AlertCircle className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-orange-700">Pengajuan Perlu Diperbaiki</p>
                      <p className="text-xs text-orange-600 mt-0.5">Mohon periksa pesan dari Admin di panel kanan, lalu kirim file dan keterangan revisi.</p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleSubmitRevision}
                    className="space-y-4 rounded-2xl border border-orange-100 bg-white p-4"
                  >
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        Keterangan Revisi
                      </p>
                      <Textarea
                        value={revisionMessage}
                        onChange={(event) => setRevisionMessage(event.target.value)}
                        placeholder="Tulis keterangan atau perubahan yang sudah Anda lakukan..."
                        className="min-h-[110px] resize-none rounded-xl bg-gray-50 border-gray-100"
                      />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        File Revisi
                      </p>
                      <input
                        id="revision-file"
                        type="file"
                        accept="application/pdf"
                        className="hidden"
                        onChange={(event) => setRevisionFile(event.target.files?.[0] || null)}
                      />
                      <label
                        htmlFor="revision-file"
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-orange-200 bg-orange-50/50 p-4 text-sm font-bold text-orange-700 transition-colors hover:bg-orange-50"
                      >
                        <Upload className="h-5 w-5" />
                        <span className="truncate">
                          {revisionFile ? revisionFile.name : "Pilih file PDF revisi"}
                        </span>
                      </label>
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmittingRevision}
                      className="w-full rounded-xl bg-orange-500 hover:bg-orange-600 text-white py-6 font-bold shadow-lg shadow-orange-500/20"
                    >
                      {isSubmittingRevision ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4 mr-2" />
                      )}
                      Kirim Revisi
                    </Button>
                  </form>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                  Pesan / Keterangan
                </p>
                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 italic text-gray-600 text-sm leading-relaxed">
                  "{data?.message || "Tidak ada pesan"}"
                </div>
              </div>

              {data?.url && (
                <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-50">
                  <Button
                    onClick={async () => {
                      const signed = await getSignedUrl(data.url);
                      setSelectedResponseUrl(signed);
                      setShowFrameRequest(true);
                    }}
                    variant="outline"
                    className="rounded-xl px-6 font-bold flex items-center gap-2 border-gray-100 text-[#2B3674] hover:bg-gray-50 shadow-sm"
                  >
                    <Eye className="h-4 w-4" />
                    Lihat Berkas
                  </Button>
                  <Button
                    onClick={handleDownload}
                    className="bg-green-500 hover:bg-green-600 text-white rounded-xl px-6 font-bold flex items-center gap-2 shadow-lg shadow-green-500/20"
                  >
                    <Download className="h-4 w-4" />
                    Unduh Berkas
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar - Response */}
        <div className="lg:col-span-4">
          <Card className="border-none shadow-xl shadow-shadow-500/10 rounded-[20px] bg-white overflow-hidden h-full">
            <CardHeader className="bg-[#4318FF]/5 pb-6">
              <CardTitle className="text-xl font-bold text-[#2B3674] flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-[#4318FF]" />
                Tanggapan Admin
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-8">
              {responses?.length < 1 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="p-4 rounded-full bg-gray-50 mb-4">
                    <Clock className="h-8 w-8 text-gray-300" />
                  </div>
                  <p className="text-sm font-bold text-gray-400">
                    Belum ada tanggapan
                  </p>
                  <p className="text-xs text-gray-400 mt-1 px-4">
                    Admin akan segera meninjau pengajuan Anda
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1 mb-4">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                      Status Terakhir
                    </p>
                    <div className="pt-1">
                      {getStatusBadge(response?.status)}
                    </div>
                  </div>

                  {/* Timeline semua response */}
                  <div className="relative pl-4 border-l-2 border-gray-100 space-y-6">
                    {responses.map((res, idx) => (
                      <div key={res.id || idx} className="relative">
                        <div className="absolute -left-[21px] top-1 h-3 w-3 rounded-full bg-[#4318FF] ring-4 ring-white" />
                        <div className="bg-[#F4F7FE] p-3 rounded-xl border border-indigo-50">
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-xs font-bold text-[#4318FF]">
                              {res.admin_name || "Admin"}
                            </span>
                            <span className="text-[10px] text-gray-400">
                              {new Date(res.updated_at || res.created_at).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap break-words text-sm text-[#2B3674] leading-relaxed">
                            {res.message || "-"}
                          </p>
                          {res.url && (
                            <Button
                              onClick={async () => {
                                const signed = await getSignedUrl(res.url);
                                setSelectedResponseUrl(signed);
                                setShowFrameResponse(true);
                              }}
                              className="w-full mt-2 bg-[#4318FF] hover:bg-[#3311CC] text-white rounded-lg py-2 text-xs font-bold"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              Lihat Berkas
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* PDF Modals */}
      {(showFrameRequest || showFrameResponse) && (
        <Motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={() => {
            setShowFrameRequest(false);
            setShowFrameResponse(false);
          }}
        >
          <Card
            className="w-full max-w-4xl h-[85dvh] md:h-auto md:max-h-[90vh] overflow-hidden rounded-[20px] border-none shadow-2xl relative flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-4 right-4 z-10">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setShowFrameRequest(false);
                  setShowFrameResponse(false);
                }}
                aria-label="Tutup pratinjau"
                className="h-10 w-10 rounded-full bg-[#2B3674]/70 backdrop-blur-md text-white hover:bg-white hover:text-[#2B3674] transition-all"
              >
                <X className="h-6 w-6" />
              </Button>
            </div>
            <div className="p-1 flex-1 min-h-0 md:min-h-[500px]">
              <IframeRequest
                url={selectedResponseUrl}
                className="w-full h-full md:h-[600px] border-none rounded-[20px]"
              />
            </div>
          </Card>
        </Motion.div>
      )}
    </div>
  );
};

export default RequestDetailUser;
