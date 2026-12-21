import { getUserDetail } from "../../../utils/api/user";
import { getRequest } from "../../../utils/api/request";
import { useLocation, useParams, Link, useNavigate } from "react-router";
import { useEffect, useRef, useState } from "react";
import { TablePengajuan } from "../request/Requests";
import {
  ArrowRight,
  Pen,
  LayoutDashboard,
  Clock,
  Users,
  CheckCircle,
  XCircle,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import StatsCard from "../StatsCard";
import { resetPasswordAction } from "../../../utils/action";
import { getSummeryDataByUserId } from "../../../utils/api/dashboardValue";
import UpdateUserForm from "./UpdateUserForm";
import ButtonPagination from "../../ui/ButtonPagination";
import { useToast } from "@/utils/hooks/useToast";
import useListParams from "@/utils/hooks/useListParams";
import ConfirmDialog from "../../ui/ConfirmDialog";
import { useUser } from "@/utils/hooks/userContext";
import { impersonateUser } from "@/utils/api/auth";
import PageHeader from "@/components/ui/PageHeader";


const LIMIT = 10; // sama dengan limit di getRequest

const UserDetail = () => {
  const { showToast } = useToast();
  const [userDetail, setUserDetail] = useState(null);
  const { params, page, listUrl, setFilter, goToPage } = useListParams();
  const filterStatus = params.get("status") || "default";
  const location = useLocation();
  // null = belum pernah termuat. page ikut disimpan supaya nomor baris cocok dengan datanya
  const [list, setList] = useState(null);
  const [loading, setLoading] = useState(true);
  const listRef = useRef(null);
  const [summery, setSummery] = useState([]);
  const { id: userId } = useParams();
  const [showForm, setShowForm] = useState(false);
  const [alertReset, setAlertReset] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isImpersonating, setIsImpersonating] = useState(false);
  const { impersonate } = useUser();
  const navigate = useNavigate();


  useEffect(() => {
    getUserDetail(localStorage.getItem("tokenKey"), userId).then((result) => {
      if (result.status === "success") setUserDetail(result.data);
    });
    getSummeryDataByUserId(setSummery, userId);
  }, [userId]);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    getRequest(userId, page, filterStatus).then((result) => {
      if (batal) return;
      setLoading(false);
      if (result.status !== "success") {
        showToast(result.message || "Gagal memuat riwayat pengajuan", "error");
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
  }, [userId, page, filterStatus]);

  const confirmReset = async () => {
    setIsResetting(true);
    const result = await resetPasswordAction(userId);
    if (result.status === "success") {
      showToast(result.message, "success");
    } else {
      showToast(result.message || "Gagal mereset password", "error");
    }
    setIsResetting(false);
    setAlertReset(false);
  };

  const handleImpersonate = async () => {
    setIsImpersonating(true);
    const token = localStorage.getItem("tokenKey");
    const result = await impersonateUser(userId, token);

    if (result.status === "success") {
      impersonate(result.user, result.accessToken);
      showToast(`Berhasil login sebagai ${result.user.full_name}`, "success");
      navigate("/dashboard");
    } else {
      showToast(result.message || "Gagal melakukan impersonasi", "error");
    }
    setIsImpersonating(false);
  };


  return (
    <>
      <UpdateUserForm
        setShowForm={setShowForm}
        userDetail={userDetail}
        showForm={showForm}
      />
      <PageHeader
        backTo={location.state?.backTo || "/admin/user"}
        icon={Users}
        title="Detail Pengguna"
        description="Informasi akun dan riwayat pengajuan"
        actions={
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <button type="button"
            onClick={() => setAlertReset(true)}
            disabled={isResetting}
            className="flex items-center gap-2 px-4 py-3 bg-white text-[#2B3674] border border-gray-100 rounded-full text-sm shadow-sm hover:bg-gray-50 hover:scale-[1.02] transition-all duration-300 font-bold disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isResetting ? "animate-spin" : ""}`} />
            <span>Reset Password</span>
          </button>
          <button type="button"
            onClick={handleImpersonate}
            disabled={isImpersonating}
            className="flex items-center gap-2 px-4 py-3 bg-emerald-500 text-white rounded-full text-sm shadow-[0_4px_14px_0_rgba(16,185,129,0.39)] hover:shadow-[0_6px_20px_rgba(16,185,129,0.23)] hover:scale-[1.02] transition-all duration-300 font-bold disabled:opacity-50"
          >
            <UserCheck className={`h-4 w-4 ${isImpersonating ? "animate-pulse" : ""}`} />
            <span>Login sebagai User</span>
          </button>
          <button type="button"
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-3 md:mr-2 bg-[#4318FF] text-white rounded-full text-sm shadow-[var(--shadow-brand-sm)] hover:shadow-[var(--shadow-brand-md)] hover:scale-[1.02] transition-all duration-300 font-bold"
          >
            <Pen className="h-4 w-4" />
            <span>Perbarui Pengguna</span>
          </button>

        </div>
        }
      />

      <div className="bg-white rounded-[20px] shadow-sm border border-gray-100 overflow-hidden mb-6 p-6">
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="relative group">
            <div className="h-28 w-28 rounded-full overflow-hidden border-4 border-gray-50 shadow-sm">
              {userDetail?.url_photo ? (
                <img
                  src={userDetail?.url_photo}
                  alt={userDetail?.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[#F4F7FE] flex items-center justify-center">
                  <Users className="h-12 w-12 text-[#4318FF]" />
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-6 gap-x-12 w-full min-w-0">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 leading-none">
                Nama Lengkap
              </p>
              <h1 className="text-xl font-bold text-[#2B3674]">
                {userDetail?.full_name || userDetail?.username || "-"}
              </h1>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 leading-none">
                Program Studi
              </p>
              <p className="text-sm font-semibold text-[#2B3674]">
                {userDetail?.prodi || "-"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 leading-none">
                NIM/ID
              </p>
              <p className="text-sm font-semibold text-[#2B3674]">
                {userDetail?.nim || "-"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 leading-none">
                Alamat Email
              </p>
              <p className="text-sm font-semibold text-[#2B3674] break-all">
                {userDetail?.email || "-"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 leading-none">
                Nomor Telepon
              </p>
              <p className="text-sm font-semibold text-[#2B3674]">
                {userDetail?.phone || "-"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 leading-none">
                NIK
              </p>
              <p className="text-sm font-semibold text-[#2B3674]">
                {userDetail?.nik || "Belum dimasukan"}
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          variant="premium"
          title={summery[0]?.label}
          value={summery[0]?.value}
          icon={LayoutDashboard}
        />
        <StatsCard
          variant="orange"
          title={summery[1]?.label}
          value={summery[1]?.value}
          icon={Clock}
        />
        <StatsCard
          variant="green"
          title={summery[3]?.label}
          value={summery[3]?.value}
          icon={CheckCircle}
        />
        <StatsCard
          variant="red"
          title={summery[2]?.label}
          value={summery[2]?.value}
          icon={XCircle}
        />
      </div>
      <div
        ref={listRef}
        aria-busy={loading}
        className="scroll-mt-24 mt-10 rounded-[20px] bg-white shadow-lg overflow-hidden"
      >
        <TablePengajuan
          requests={list?.requests}
          page={list?.page}
          limit={LIMIT}
          loading={loading}
          listUrl={listUrl}
          dontDisplayUsername={true}
          onStatusFilter={(status) => setFilter("status", status)}
          currentStatus={filterStatus}
        />
        {list && (
          <ButtonPagination
            page={page}
            limit={LIMIT}
            totalData={list.totalData}
            itemLabel="pengajuan"
            loading={loading}
            onPageChange={goToPage}
            scrollTargetRef={listRef}
          />
        )}
      </div>
      <ConfirmDialog
        isOpen={alertReset}
        onClose={() => setAlertReset(false)}
        onConfirm={confirmReset}
        title="Reset Password"
        description="Apakah Anda yakin ingin mereset password pengguna ini? Password akan dikembalikan ke NIK user."
        confirmText="Reset Password"
        variant="warning"
      />
    </>
  );
};


export default UserDetail;
