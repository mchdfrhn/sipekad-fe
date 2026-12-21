import {
  Send,
  Eye,
  Filter,
  Play,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { STATUS_LABEL_ADMIN, ACTIVE_STATUSES } from "../../../utils/constant";
import { motion as Motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { getAllRequestForAdmin } from "../../../utils/api/request";
import { Link } from "react-router";
import useListParams from "@/utils/hooks/useListParams";
import { useToast } from "@/utils/hooks/useToast";
import ButtonPagination from "@/components/ui/ButtonPagination";
import { Button } from "@/components/ui/button";
import { Skeleton, TableSkeleton } from "@/components/ui/Loading";
import EmptyState from '../../ui/EmptyState';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import PageHeader from "@/components/ui/PageHeader";

const LIMIT = 15;

const RequestAdmin = () => {
  const { showToast } = useToast();
  // Filter status juga bisa datang dari kartu di dashboard admin (?status=...)
  const { params, page, listUrl, setFilter, goToPage } = useListParams();
  const filterStatus = params.get("status") || "default";
  const filterType = params.get("jenis") || "default";
  const searchTerm = params.get("q") || "";
  // null = belum pernah termuat. page ikut disimpan supaya nomor baris cocok dengan datanya
  const [list, setList] = useState(null);
  const [loading, setLoading] = useState(true);
  const listRef = useRef(null);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    getAllRequestForAdmin(page, LIMIT, filterStatus, filterType, searchTerm).then((result) => {
      if (batal) return;
      setLoading(false);
      if (result.status !== "success") {
        showToast(result.error?.message || "Gagal memuat pengajuan", "error");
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
  }, [page, filterStatus, filterType, searchTerm]);

  return (
    <div className="space-y-4">
      <PageHeader icon={Send} title="Manajemen Pengajuan" description="Kelola seluruh pengajuan surat masuk" />

      <Motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        ref={listRef}
        aria-busy={loading}
        className="scroll-mt-24 border-0 shadow-lg rounded-[20px] bg-white overflow-hidden"
      >
        <TablePengajuan
          requests={list?.requests}
          page={list?.page}
          limit={LIMIT}
          loading={loading}
          listUrl={listUrl}
          dontDisplayUsername={false}
          onStatusFilter={(status) => setFilter("status", status)}
          onTypeFilter={(type) => setFilter("jenis", type)}
          currentStatus={filterStatus}
          currentType={filterType}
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
      </Motion.div>
    </div>
  );
};

// requests kosong (undefined) berarti data belum pernah termuat
export const TablePengajuan = ({
  requests,
  page,
  limit,
  loading,
  listUrl,
  dontDisplayUsername,
  onStatusFilter,
  onTypeFilter,
  currentStatus,
  currentType,
}) => {
  const colCount = dontDisplayUsername ? 6 : 7;
  const linkState = listUrl ? { backTo: listUrl } : undefined;
  const dim = loading && requests ? "opacity-50" : "";

  const typeOptions = [
    { label: "Semua Jenis", value: "default" },
    { label: "Mahasiswa Aktif", value: "Mahasiswa Aktif" },
    { label: "Keterangan Cuti", value: "Keterangan Cuti" },
    { label: "Keterangan Lulus", value: "Keterangan Lulus" },
    { label: "Pengunduran Diri", value: "Pengunduran Diri" },
    { label: "Transkrip Nilai", value: "Transkrip Nilai" },
    { label: "Surat Sempro", value: "Surat Sempro" },
    { label: "Seminar KP", value: "Seminar KP" },
    { label: "Sidang Skripsi", value: "Sidang Skripsi" },
    { label: "Yudisium", value: "Yudisium" },
    { label: "Judul Skripsi", value: "Judul Skripsi" },
    { label: "Judul Kerja Praktik", value: "Judul Kerja Praktik" },
    { label: "Pengantar Kerja Praktik", value: "Pengantar Kerja Praktik" },
    { label: "Penugasan Dosen Skripsi", value: "Penugasan Dosen Skripsi" },
    {
      label: "Penugasan Dosen Kerja Praktik",
      value: "Penugasan Dosen Kerja Praktik",
    },
  ];

  const statusOptions = [
    { label: "Semua Status", value: "default" },
    { label: "Masuk", value: "masuk" },
    { label: "Diproses", value: "diproses" },
    { label: "Ditolak", value: "ditolak" },
    { label: "Selesai", value: "selesai" },
    { label: "Diajukan", value: "submitted" },
    { label: "Verifikasi", value: "reviewing" },
    { label: "Pengerjaan", value: "processing" },
    { label: "Butuh Revisi", value: "revision_required" },
  ];

  return (
    <Motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full overflow-x-auto p-4 md:px-0 md:pb-0"
    >
      {/* Phones: cards instead of a table that would need sideways scrolling */}
      <div className="md:hidden space-y-3">
        {(onTypeFilter || onStatusFilter) && (
          <div className="flex gap-2">
            {onTypeFilter && (
              <FilterChip
                label="Jenis"
                options={typeOptions}
                current={currentType}
                onSelect={onTypeFilter}
              />
            )}
            {onStatusFilter && (
              <FilterChip
                label="Status"
                options={statusOptions}
                current={currentStatus}
                onSelect={onStatusFilter}
              />
            )}
          </div>
        )}
        {!requests ? (
          loading && [...Array(5)].map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
        ) : requests.length === 0 ? (
          <EmptyState
            variant="search"
            title="Tidak ada pengajuan"
            description="Tidak ada pengajuan yang cocok dengan filter saat ini."
          />
        ) : (
          requests.map((value, index) => (
            <Link
              key={value.id ?? index}
              to={`/admin/pengajuan/${value.id}`}
              state={linkState}
              className={`flex items-start gap-3 rounded-2xl border border-gray-100 bg-white p-3.5 active:bg-indigo-50/50 transition ${dim}`}
            >
              {!dontDisplayUsername && (
                <Avatar className="h-9 w-9 shrink-0 border border-indigo-100">
                  <AvatarImage src={value.url_photo} className="object-cover" />
                  <AvatarFallback className="bg-gradient-to-br from-[#4318FF] to-[#7C5FFF] text-white font-bold text-xs">
                    {value.full_name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                {!dontDisplayUsername && (
                  <p className="text-sm font-bold text-[#2B3674] truncate">
                    {value.full_name}
                  </p>
                )}
                <p className="text-sm font-semibold text-[#4318FF] leading-snug">
                  {value.type}
                </p>
                {value.message && (
                  <p className="text-xs text-gray-500 line-clamp-2">{value.message}</p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <StatusBadgeAdmin status={value.status} />
                  <span className="text-[11px] font-medium text-gray-400">
                    {new Date(value.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 self-center text-gray-300" />
            </Link>
          ))
        )}
      </div>

      <table className="hidden md:table w-full">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="hidden sm:table-cell px-3 md:px-6 py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">
              No
            </th>
            {!dontDisplayUsername && (
              <th className="px-3 md:px-6 py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">
                Nama Pemohon
              </th>
            )}
            <th className="px-3 md:px-6 py-3 text-left whitespace-nowrap">
              {onTypeFilter ? (
                <DropdownMenu>
                  <DropdownMenuTrigger className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider hover:text-[#4318FF] focus:outline-none transition-colors cursor-pointer">
                    Jenis Surat <Filter className="h-3 w-3" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    className="bg-white max-h-[300px] overflow-y-auto border-none shadow-xl"
                  >
                    {typeOptions.map((option) => (
                      <DropdownMenuItem
                        key={option.value}
                        onClick={() => onTypeFilter(option.value)}
                        className={`cursor-pointer font-bold px-4 py-2 rounded-lg ${currentType === option.value ? "bg-indigo-50 text-[#4318FF]" : "text-[#2B3674] hover:bg-indigo-50 hover:text-[#4318FF]"}`}
                      >
                        {option.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Jenis Surat</span>
              )}
            </th>
            <th className="hidden md:table-cell px-3 md:px-6 py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">
              Pesan
            </th>
            <th className="hidden lg:table-cell px-3 md:px-6 py-3 text-left text-xs font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">
              Tanggal
            </th>
            <th className="px-3 md:px-6 py-3 text-left whitespace-nowrap">
              {onStatusFilter ? (
                <DropdownMenu>
                  <DropdownMenuTrigger className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider hover:text-[#4318FF] focus:outline-none transition-colors cursor-pointer">
                    Status <Filter className="h-3 w-3" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    className="bg-white border-none shadow-xl"
                  >
                    {statusOptions.map((option) => (
                      <DropdownMenuItem
                        key={option.value}
                        onClick={() => onStatusFilter(option.value)}
                        className={`cursor-pointer font-bold px-4 py-2 rounded-lg ${currentStatus === option.value ? "bg-indigo-50 text-[#4318FF]" : "text-[#2B3674] hover:bg-indigo-50 hover:text-[#4318FF]"}`}
                      >
                        {option.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Status</span>
              )}
            </th>
            <th className="px-3 md:px-6 py-3 text-center text-xs font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">
              Aksi
            </th>
          </tr>
        </thead>
        <tbody className={`divide-y divide-gray-50 transition-opacity ${dim}`}>
          {!requests ? (
            loading && <TableSkeleton rows={limit} cols={colCount} />
          ) : requests.length === 0 ? (
            <tr>
              <td colSpan={colCount}>
                <EmptyState
                  variant="search"
                  title="Tidak ada pengajuan"
                  description="Tidak ada pengajuan yang cocok dengan filter saat ini."
                />
              </td>
            </tr>
          ) : (
            <>
              {requests.map((value, index) => (
                <Motion.tr
                  key={index}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05, duration: 0.3 }}
                  className={`group hover:bg-indigo-50/30 transition-colors border-b border-gray-50 last:border-0 ${
                    index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                  }`}
                >
                  <td className="hidden sm:table-cell px-3 md:px-6 py-2.5 whitespace-nowrap">
                    <span className="text-xs md:text-sm font-bold text-[#2B3674]">
                      {(page - 1) * limit + index + 1}
                    </span>
                  </td>

                  {!dontDisplayUsername && (
                    <td className="px-3 md:px-6 py-2.5">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-6 w-6 md:h-8 md:w-8 shrink-0 border border-indigo-100">
                          <AvatarImage
                            src={value.url_photo}
                            className="object-cover"
                          />
                          <AvatarFallback className="bg-gradient-to-br from-[#4318FF] to-[#7C5FFF] text-white font-bold text-xs">
                            {value.full_name?.charAt(0) || "U"}
                          </AvatarFallback>
                        </Avatar>
                        <Link
                          to={`/admin/user/${value.user_id}`}
                          state={linkState}
                          className="text-xs md:text-sm font-bold text-[#2B3674] hover:text-[#4318FF] transition-colors truncate max-w-[120px] md:max-w-none block"
                        >
                          {value.full_name}
                        </Link>
                      </div>
                    </td>
                  )}

                  <td className="px-3 md:px-6 py-2.5">
                    <div className="flex flex-col gap-1 items-start">
                      <span className="text-xs md:text-sm font-bold text-[#2B3674]">
                        {value.type}
                      </span>
                      {value.type?.toLowerCase() === "pengunduran diri" && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            value.needs_statement_letter
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-gray-100 text-gray-600 border border-gray-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              value.needs_statement_letter
                                ? "bg-blue-600"
                                : "bg-gray-400"
                            }`}
                          />
                          {value.needs_statement_letter
                            ? "Perlu Surat Balasan"
                            : "Tanpa Surat Balasan"}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="hidden md:table-cell px-3 md:px-6 py-2.5 max-w-[300px]">
                    <span
                      className="text-sm text-gray-500 block truncate"
                      title={value.message}
                    >
                      {value.message}
                    </span>
                  </td>

                  <td className="hidden lg:table-cell px-3 md:px-6 py-2.5">
                    <span className="text-xs md:text-sm font-bold text-[#2B3674]">
                      {new Date(value.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </td>

                  <td className="px-3 md:px-6 py-2.5 text-center">
                    <StatusBadgeAdmin status={value.status} />
                  </td>

                  <td className="px-3 md:px-6 py-2.5">
                    <div className="flex justify-center">
                      <Link to={`/admin/pengajuan/${value.id}`} state={linkState}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={`h-7 w-7 md:h-8 md:w-8 rounded-xl transition-all ${
                            ACTIVE_STATUSES.includes(value.status)
                              ? "bg-green-50 text-green-600 hover:bg-green-100"
                              : "bg-blue-50 text-blue-600 hover:bg-blue-100"
                          }`}
                        >
                          {ACTIVE_STATUSES.includes(value.status) ? (
                            <Play className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </Link>
                    </div>
                  </td>
                </Motion.tr>
              ))}
            </>
          )}
        </tbody>
      </table>
    </Motion.div>
  );
};

const statusBadgeStyles = {
  submitted: "bg-blue-50 text-blue-600 border-blue-200",
  pending: "bg-blue-50 text-blue-600 border-blue-200",
  reviewing: "bg-purple-50 text-purple-600 border-purple-200",
  processing: "bg-teal-50 text-teal-600 border-teal-200",
  revision_required: "bg-orange-50 text-orange-600 border-orange-200",
  rejected: "bg-red-50 text-red-600 border-red-200",
  canceled: "bg-red-50 text-red-600 border-red-200",
  completed: "bg-green-50 text-green-600 border-green-200",
};

const FilterChip = ({ label, options, current, onSelect }) => {
  const active = current && current !== "default";
  const selected = options.find((o) => o.value === current);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={`flex min-w-0 flex-1 items-center justify-between gap-1 rounded-full border px-3.5 h-10 text-xs font-bold transition-colors ${
          active
            ? "border-[#4318FF] bg-indigo-50 text-[#4318FF]"
            : "border-gray-200 bg-white text-[#2B3674]"
        }`}
      >
        <span className="truncate">
          {active ? selected?.label : label}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="bg-white max-h-[60dvh] overflow-y-auto border-none shadow-xl"
      >
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => onSelect(option.value)}
            className={`cursor-pointer font-bold px-4 py-2.5 rounded-lg ${current === option.value ? "bg-indigo-50 text-[#4318FF]" : "text-[#2B3674]"}`}
          >
            {option.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const StatusBadgeAdmin = ({ status }) => (
  <span
    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border
      ${statusBadgeStyles[status] || "bg-gray-50 text-gray-600 border-gray-200"}`}
  >
    {STATUS_LABEL_ADMIN[status] || status}
  </span>
);

export default RequestAdmin;
