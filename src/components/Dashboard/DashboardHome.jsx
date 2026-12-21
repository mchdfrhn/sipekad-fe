import { Link } from "react-router";
import {
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getRequest } from "../../utils/api/request";
import { getSummeryDataByUserId } from "../../utils/api/dashboardValue";
import StatsCard from "../admin/StatsCard";
import TableRiwayatUser from "./TableRiwayatUser";
import { Button } from "@/components/ui/button";
import { useToast } from "@/utils/hooks/useToast";
import DistribusiPengajuan from "../chart/DistribusiPengajuan";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import useListParams from "@/utils/hooks/useListParams";
import ButtonPagination from "@/components/ui/ButtonPagination";
import { motion as Motion } from "motion/react";
import { useUser } from "../../utils/hooks/userContext";
import OpenEventsBanner from "../event/OpenEventsBanner";

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 11) return "Selamat Pagi";
  if (h < 15) return "Selamat Siang";
  if (h < 18) return "Selamat Sore";
  return "Selamat Malam";
};

const LIMIT = 10; // sama dengan limit di getRequest

const DashboardHome = () => {
  const { showToast } = useToast();
  const { userData } = useUser();
  const { page, listUrl, goToPage } = useListParams();
  // null = belum pernah termuat. page ikut disimpan supaya nomor baris cocok dengan datanya
  const [list, setList] = useState(null);
  const listRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState([]);

  const userId = userData?.id;

  useEffect(() => {
    if (userId) getSummeryDataByUserId(setSummary, userId);
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    let batal = false;
    setLoading(true);
    getRequest(userId, page).then((result) => {
      if (batal) return;
      setLoading(false);
      if (result.status !== "success") {
        showToast(result.message || "Gagal mengambil data", "error");
        return;
      }
      if (page > 1 && page > result.totalPage) {
        goToPage(result.totalPage, { replace: true });
        return;
      }
      setList({ requests: result.data, page: result.page, totalData: result.totalData });
    });
    return () => {
      batal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, page]);

  const summaryValue = (label) =>
    summary.find((item) => item.label === label)?.value || 0;
  const totalRequest = summaryValue("Total Pengajuan");
  const successRequest = summaryValue("Selesai");
  const procesingRequest = summaryValue("Masuk") + summaryValue("Diproses");
  const rejectedRequest = summaryValue("Ditolak");

  const displayName = userData?.full_name || userData?.username || "Pengguna";

  return (
    <Motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            staggerChildren: 0.2,
            delayChildren: 0.1,
          },
        },
      }}
      className="space-y-6"
    >
      {/* Welcome Card */}
      <Motion.div
        variants={{
          hidden: { opacity: 0, y: -16 },
          visible: { opacity: 1, y: 0 },
        }}
        className="relative w-full rounded-[20px] overflow-hidden bg-gradient-to-r from-[#4318FF] to-[#7C5FFF] p-6 md:p-8 shadow-lg shadow-indigo-500/30"
      >
        {/* decorative orbs */}
        <div className="pointer-events-none absolute -top-8 -right-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-24 w-24 rounded-full bg-white/10 blur-xl" />

        <div className="relative flex items-center justify-between gap-4">
          <div>
            <p className="text-indigo-200 text-sm font-medium mb-1">{getGreeting()} 👋</p>
            <h1 className="text-2xl md:text-3xl font-bold text-white leading-tight">{displayName}</h1>
            <p className="text-indigo-200 text-sm mt-2">Selamat datang di dashboard pengajuan surat.</p>
            {/* stat pills */}
            <div className="flex flex-wrap gap-2 mt-4">
              <span className="inline-flex items-center gap-1.5 bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full">
                <FileText className="h-3 w-3" /> {totalRequest} Total
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full">
                <Clock className="h-3 w-3" /> {procesingRequest} Diproses
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full">
                <CheckCircle className="h-3 w-3" /> {successRequest} Selesai
              </span>
            </div>
          </div>
          {/* avatar */}
          <div className="shrink-0 h-16 w-16 md:h-20 md:w-20 rounded-full bg-white/20 border-2 border-white/40 flex items-center justify-center shadow-lg overflow-hidden">
            {userData?.url_photo ? (
              <img src={userData.url_photo} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              <Users className="h-8 w-8 md:h-10 md:w-10 text-white" />
            )}
          </div>
        </div>
      </Motion.div>

      <OpenEventsBanner />

      {/* Stats Cards */}
      <Motion.div
        variants={{
          hidden: { opacity: 0, y: 20 },
          visible: { opacity: 1, y: 0 },
        }}
        className="grid gap-6 md:grid-cols-2 lg:grid-cols-4"
      >
        <StatsCard
          title="Total Pengajuan"
          value={totalRequest}
          icon={FileText}
          variant="premium"
        />
        <StatsCard
          title="Diproses"
          value={procesingRequest}
          icon={Clock}
          variant="orange"
        />
        <StatsCard
          title="Ditolak"
          value={rejectedRequest}
          icon={XCircle}
          variant="red"
        />
        <StatsCard
          title="Diterima"
          value={successRequest}
          icon={CheckCircle}
          variant="green"
        />
      </Motion.div>

      {/* Charts Section */}
      <Motion.div
        variants={{
          hidden: { opacity: 0 },
          visible: { 
            opacity: 1, 
            transition: {
              duration: 1,
              ease: "easeOut"
            }
          },
        }}
        className="grid gap-6"
      >
        <Card className="rounded-[20px] border-none shadow-sm overflow-hidden bg-white">
          <CardHeader className="px-8 pt-8 pb-0">
            <CardTitle className="text-lg font-bold text-[#2B3674]">
              Distribusi Pengajuan
            </CardTitle>
            <CardDescription className="text-sm font-medium text-gray-400">
              Statistik pengajuan surat dalam 7 hari terakhir
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="h-[300px] w-full min-h-[300px]">
              <DistribusiPengajuan days={7} />
            </div>
          </CardContent>
        </Card>
      </Motion.div>

      {/* Recent Request Table */}
      <Motion.div
        variants={{
          hidden: { opacity: 0, y: 20 },
          visible: { opacity: 1, y: 0 },
        }}
      >
        <div ref={listRef} aria-busy={loading} className="scroll-mt-24">
          <TableRiwayatUser
            historyRequest={list?.requests}
            page={list?.page}
            limit={LIMIT}
            isLoading={loading}
            listUrl={listUrl}
            footer={
              list && (
                <ButtonPagination
                  page={page}
                  limit={LIMIT}
                  totalData={list.totalData}
                  itemLabel="pengajuan"
                  loading={loading}
                  onPageChange={goToPage}
                  scrollTargetRef={listRef}
                />
              )
            }
          />
        </div>
      </Motion.div>
    </Motion.div>
  );
};

export default DashboardHome;
