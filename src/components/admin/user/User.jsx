import {
  Trash,
  User as UserIcon,
  Plus,
  Search,
  Filter,
  Lock,
  Clock,
  Users,
} from "lucide-react";
import { motion as Motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { getAllUserForAdmin } from "../../../utils/api/user";
import { Link } from "react-router";
import AddUserForm from "./AddUserForm";
import { deleteUserForAdmin, resetPasswordAction } from "../../../utils/action";
import ConfirmDialog from "../../ui/ConfirmDialog";
import { TableSkeleton } from "@/components/ui/Loading";
import EmptyState from '../../ui/EmptyState';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STUDENT_PRODI } from "@/utils/constant";
import { useToast } from "@/utils/hooks/useToast";
import useListParams from "@/utils/hooks/useListParams";
import ButtonPagination from "@/components/ui/ButtonPagination";
import { getPendingUsers } from "../../../utils/api/user";
import PageHeader from "@/components/ui/PageHeader";

const LIMIT = 15;

const User = () => {
  const { showToast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const { params, page, listUrl, setFilter, goToPage } = useListParams();
  const filterProdi = params.get("prodi") || "default";
  const searchTerm = params.get("q") || "";
  // null = belum pernah termuat. page ikut disimpan supaya nomor baris cocok dengan datanya
  const [list, setList] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const listRef = useRef(null);
  const [alertDelete, setAlertDelete] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alertReset, setAlertReset] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const handleResetClick = (id) => {
    setSelectedUserId(id);
    setAlertReset(true);
  };

  const confirmReset = async () => {
    if (selectedUserId) {
      setIsResetting(true);
      const result = await resetPasswordAction(selectedUserId);
      if (result && result.status === "success") {
        showToast(result.message, "success");
      } else {
        showToast(result.message || "Gagal mereset password", "error");
      }
      setAlertReset(false);
      setSelectedUserId(null);
      setIsResetting(false);
    }
  };

  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    getAllUserForAdmin(page, LIMIT, filterProdi, searchTerm).then((result) => {
      if (batal) return;
      setLoading(false);
      if (result.status !== "success") {
        showToast(result.message || "Gagal memuat pengguna", "error");
        return;
      }
      // Halaman bisa melebihi total, misalnya setelah data terakhirnya dihapus
      if (page > 1 && page > result.totalPage) {
        goToPage(result.totalPage, { replace: true });
        return;
      }
      setList({ users: result.data, page: result.page, totalData: result.totalData });
    });
    return () => {
      batal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filterProdi, searchTerm, reloadKey]);

  useEffect(() => {
    // fetch pending count for badge
    getPendingUsers().then((r) => {
      if (r.status === "success") setPendingCount(r.totalData ?? r.data?.length ?? 0);
    });
  }, []);

  const handleDeleteClick = (id) => {
    setSelectedUserId(id);
    setAlertDelete(true);
  };

  const confirmDelete = async () => {
    if (selectedUserId) {
      const result = await deleteUserForAdmin(selectedUserId);

      if (result && result.status === "success") {
        showToast("User berhasil dihapus", "success");
        reload();
      } else {
        showToast("Gagal menghapus user", "error");
      }

      setAlertDelete(false);
      setSelectedUserId(null);
    }
  };

  const headers = [
    "No",
    "Nama Lengkap",
    "NIM",
    "Prodi",
    "Email",
    "No. Telepon",
    "Aksi",
  ];

  const prodiOptions = [
    { label: "Semua Prodi", value: "default" },
    ...Object.values(STUDENT_PRODI).map((prodi) => ({
      label: prodi,
      value: prodi,
    })),
  ];

  return (
    <>
      <AddUserForm
        showForm={showForm}
        setShowForm={setShowForm}
        onSuccess={reload}
      />


      <Motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col h-full gap-4"
      >
        <PageHeader
          icon={Users}
          title="Manajemen Pengguna"
          description="Kelola akun mahasiswa dan admin"
          className="mb-0"
          actions={
            <Motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 bg-[#4318FF] hover:bg-[#3311CC] text-white rounded-full px-5 py-2.5 text-sm font-bold shadow-[var(--shadow-brand-sm)] hover:shadow-[var(--shadow-brand-md)] transition-all duration-300 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" /> Tambah User
            </Motion.button>
          }
        />
        {/* Tab navigasi */}
        <div className="flex gap-2 border-b border-gray-100 pb-0">
          <Link
            to="/admin/user"
            className="px-4 py-2 text-sm font-semibold text-[#4318FF] border-b-2 border-[#4318FF] -mb-px"
          >
            Semua User
          </Link>
          <Link
            to="/admin/user/pending"
            className="px-4 py-2 text-sm font-semibold text-gray-400 hover:text-[#4318FF] -mb-px flex items-center gap-1.5"
          >
            <Clock className="h-3.5 w-3.5" />
            Menunggu Persetujuan
            {pendingCount > 0 && (
              <span className="bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                {pendingCount}
              </span>
            )}
          </Link>
        </div>

        <Card ref={listRef} className="scroll-mt-24 border-0 shadow-lg rounded-[20px] bg-white flex flex-col overflow-hidden">
          <CardContent className="p-0" aria-busy={loading}>
            <Motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="w-full overflow-x-auto"
            >
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    {headers.map((header) => {
                      if (header === "Prodi") {
                        return (
                          <th
                            key={header}
                            className="px-4 md:px-6 py-3 text-left"
                          >
                            <DropdownMenu>
                              <DropdownMenuTrigger className="flex items-center gap-2 text-[10px] md:text-xs font-bold text-gray-400 uppercase tracking-wider hover:text-[#4318FF] focus:outline-none transition-colors cursor-pointer">
                                {header} <Filter className="h-3 w-3" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="start"
                                className="bg-white border-none shadow-xl"
                              >
                                {prodiOptions.map((option) => (
                                  <DropdownMenuItem
                                    key={option.value}
                                    onClick={() =>
                                      setFilter("prodi", option.value)
                                    }
                                    className={`cursor-pointer capitalize px-4 py-2 text-sm font-semibold transition-colors duration-200 rounded-lg ${
                                      filterProdi === option.value
                                        ? "bg-indigo-50 text-[#4318FF]"
                                        : "text-[#2B3674] hover:bg-indigo-50 hover:text-[#4318FF]"
                                    }`}
                                  >
                                    {option.label}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </th>
                        );
                      }
                      const isMobileHidden = [
                        "NIM",
                        "Email",
                        "No. Telepon",
                      ].includes(header);
                      return (
                        <th
                          key={header}
                          className={`px-4 md:px-6 py-3 text-left text-[10px] md:text-xs font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap ${isMobileHidden ? "hidden md:table-cell" : ""}`}
                        >
                          {header}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className={`transition-opacity ${loading && list ? "opacity-50" : ""}`}>
                  {!list ? (
                    loading && <TableSkeleton rows={LIMIT} cols={headers.length} />
                  ) : list.users.length === 0 ? (
                    <tr>
                      <td colSpan={headers.length}>
                        <EmptyState
                          variant="data"
                          title="Belum ada pengguna"
                          description="Tambah pengguna baru untuk mulai mengelola akun mahasiswa."
                        />
                      </td>
                    </tr>
                  ) : (
                    <>
                      {list.users.map((value, index) => (
                        <Motion.tr
                          key={value.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05, duration: 0.3 }}
                          className={`group transition-colors border-b border-gray-50 last:border-0 hover:bg-blue-50/50 ${
                            index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                          }`}
                        >
                          <td className="px-4 md:px-6 py-2.5 whitespace-nowrap">
                            <span className="text-xs md:text-sm font-bold text-[#2B3674]">
                              {(list.page - 1) * LIMIT + index + 1}
                            </span>
                          </td>
                          <td className="px-4 md:px-6 py-2.5 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <Link to={`/admin/user/${value.id}`} state={{ backTo: listUrl }}>
                                <Avatar className="h-6 w-6 md:h-8 md:w-8">
                                  <AvatarImage
                                    src={value?.url_photo}
                                    className="object-cover"
                                  />
                                  <AvatarFallback className="bg-blue-100 text-[#4318FF] font-bold text-xs">
                                    {value.full_name?.charAt(0) || "U"}
                                  </AvatarFallback>
                                </Avatar>
                              </Link>
                              <Link
                                to={`/admin/user/${value.id}`}
                                state={{ backTo: listUrl }}
                                className="text-xs md:text-sm font-bold text-[#2B3674] hover:text-[#4318FF] truncate max-w-[120px] md:max-w-none block"
                              >
                                {value.full_name}
                              </Link>
                            </div>
                          </td>
                          <td className="hidden md:table-cell px-6 py-2.5 whitespace-nowrap">
                            <span className="text-sm font-bold text-[#2B3674]">
                              {value.nim}
                            </span>
                          </td>
                          <td className="px-4 md:px-6 py-2.5 whitespace-nowrap">
                            <span className="text-xs md:text-sm font-bold text-[#2B3674] capitalize">
                              {value.prodi || "-"}
                            </span>
                          </td>
                          <td className="hidden lg:table-cell px-6 py-2.5 whitespace-nowrap">
                            <span className="text-sm text-gray-600">
                              {value.email}
                            </span>
                          </td>
                          <td className="hidden lg:table-cell px-6 py-2.5 whitespace-nowrap">
                            <span className="text-sm text-gray-600">
                              {value.phone}
                            </span>
                          </td>
                          <td className="px-4 md:px-6 py-2.5 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleResetClick(value.id)}
                                className="h-7 w-7 md:h-8 md:w-8 text-amber-500 bg-amber-50 hover:bg-amber-100 hover:text-amber-700 rounded-lg"
                                title="Reset Password"
                              >
                                <Lock className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteClick(value.id)}
                                className="h-7 w-7 md:h-8 md:w-8 text-red-500 bg-red-50 hover:bg-red-100 hover:text-red-700 rounded-lg"
                                title="Hapus User"
                              >
                                <Trash className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </Motion.tr>
                      ))}
                    </>
                  )}
                </tbody>
              </table>
            </Motion.div>

            {list && (
              <ButtonPagination
                page={page}
                limit={LIMIT}
                totalData={list.totalData}
                itemLabel="pengguna"
                loading={loading}
                onPageChange={goToPage}
                scrollTargetRef={listRef}
              />
            )}
          </CardContent>
        </Card>
        <ConfirmDialog
          isOpen={alertDelete}
          onClose={() => setAlertDelete(false)}
          onConfirm={confirmDelete}
          title="Hapus Pengguna"
          description="Apakah Anda yakin ingin menghapus pengguna ini? Tindakan ini tidak dapat dibatalkan dan akan menghapus semua data yang terkait."
          confirmText="Hapus Pengguna"
          variant="danger"
        />
        <ConfirmDialog
          isOpen={alertReset}
          onClose={() => setAlertReset(false)}
          onConfirm={confirmReset}
          title="Reset Password"
          description="Apakah Anda yakin ingin mereset password pengguna ini? Password akan dikembalikan ke NIK user."
          confirmText="Reset Password"
          variant="warning"
        />
      </Motion.div>
    </>
  );
};


export default User;
