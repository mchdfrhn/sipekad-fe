import {
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
  Link,
} from "react-router";
import SidebarAdmin from "../sidebar/SidebarAdmin";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import {
  formatPathToBreadcrumb,
  formatDateRelative,
} from "../../utils/helpers";
import {
  getDashboardActivities,
  markAsRead,
} from "../../utils/api/dashboardValue";
import { useUser } from "../../utils/hooks/userContext";
import { cn } from "@/lib/utils";
import {
  Search,
  Bell,
  Menu,
  User,
  Settings,
  HelpCircle,
  LogOut,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { motion as Motion, AnimatePresence } from "motion/react";
import { useState, useEffect, useRef } from "react";
import ConfirmDialog from "../ui/ConfirmDialog";
import { AdminChatAssistant } from "../assistant-ui/AdminChatAssistant";
import { logout } from "../../utils/api/auth";

const LayoutAdmin = () => {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { userData: user } = useUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const breadcrumbs = formatPathToBreadcrumb(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  // Local state for search input to ensure smooth typing
  const [searchValue, setSearchValue] = useState(searchParams.get("q") || "");
  const debounceTimer = useRef(null);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  // Only these pages read the `q` param, so the mobile search toggle is shown only there.
  const isSearchable = /^\/admin\/(pengajuan|user)\/?$/.test(pathname);

  // Check if current page is Dashboard (exact match for /admin or /admin/)
  const isDashboard = pathname === "/admin" || pathname === "/admin/";

  // Update local state when URL changes (e.g., navigating between pages or back/forward)
  useEffect(() => {
    setSearchValue(searchParams.get("q") || "");
  }, [searchParams]);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchValue(value);

    // Clear previous timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    // Set new timer for debounced URL update
    debounceTimer.current = setTimeout(() => {
      const newParams = new URLSearchParams(window.location.search);
      newParams.delete("hal"); // hasil pencarian baru mulai dari halaman 1
      if (value) {
        newParams.set("q", value);
      } else {
        newParams.delete("q");
      }
      setSearchParams(newParams, { replace: true });
    }, 300); // 300ms debounce
  };

  const clearSearch = () => {
    setSearchValue("");
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    const newParams = new URLSearchParams(window.location.search);
    newParams.delete("q");
    newParams.delete("hal");
    setSearchParams(newParams, { replace: true });
  };

  useEffect(() => {
    const handleScroll = () => {
      // Logic for adding background when scrolled inside the main content
      const mainContent = document.getElementById("main-content-area");
      if (mainContent && mainContent.scrollTop > 10) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    const mainContent = document.getElementById("main-content-area");
    if (mainContent) {
      mainContent.addEventListener("scroll", handleScroll);
    }

    return () => {
      if (mainContent) mainContent.removeEventListener("scroll", handleScroll);
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, []);

  useEffect(() => {
    // Initial fetch of notifications
    getDashboardActivities(null, setNotifications);

    // Refresh notifications every minute
    const interval = setInterval(() => {
      getDashboardActivities(null, setNotifications);
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      try {
        await markAsRead(notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)),
        );
      } catch {
        // silent — UI still navigates
      }
    }
    navigate(`/admin/pengajuan/${notif.id}`);
  };


  const confirmLogout = async () => {
    const token = localStorage.getItem("tokenKey");
    localStorage.removeItem("tokenKey");
    localStorage.removeItem("user");
    navigate("/");
    if (token) logout(token).catch(() => {});
  };

  const getInitials = (name) => {
    if (!name) return "A";
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  if (user?.role !== "admin") {
    return (
      <div className="h-screen w-full flex flex-col justify-center items-center bg-gray-50">
        <h1 className="text-3xl font-bold text-gray-800">Access Denied</h1>
        <p className="text-gray-500 mt-2">
          You do not have permission to view this page.
        </p>
        <Button className="mt-4" onClick={() => (window.location.href = "/")}>
          Go Home
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-dvh w-full bg-[#F4F7FE] overflow-hidden">
      {/* Sidebar - Fixed on Desktop */}
      <div className="hidden md:block w-[280px] shrink-0 bg-white h-full relative z-20">
        <SidebarAdmin />
      </div>

      {/* Main Content Area */}
      <div
        id="main-content-area"
        className="group/layout flex flex-col flex-1 h-full overflow-y-auto no-scrollbar relative"
      >
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 px-3 py-3 md:px-6 md:py-4 bg-[#F4F7FE]/85 backdrop-blur-md">
          <div
            className={`flex items-center justify-between gap-2 md:gap-4 bg-white rounded-full pl-1.5 md:pl-6 pr-1.5 md:pr-2.5 py-1.5 md:py-2.5 transition-shadow duration-300 ${
              scrolled ? "shadow-[0_8px_30px_rgba(67,24,255,0.08)]" : "shadow-sm"
            }`}
          >
          {/* Mobile Sidebar Toggle */}
          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 md:hidden rounded-full hover:bg-gray-100 h-10 w-10"
              >
                <Menu className="h-5 w-5 text-gray-500" />
                <span className="sr-only">Buka menu navigasi</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 border-r-0 w-[85vw] max-w-[300px]">
              <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
              <SheetDescription className="sr-only">Daftar halaman aplikasi</SheetDescription>
              <SidebarAdmin onClose={() => setIsSheetOpen(false)} />
            </SheetContent>
          </Sheet>
          <Motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-1 flex-col justify-center min-w-0 overflow-hidden"
          >
            <Breadcrumb>
              <BreadcrumbList className="flex-nowrap whitespace-nowrap">
                {breadcrumbs.map((crumb, index) => (
                  // Only the parent and current page fit next to the profile controls; older crumbs show on 2xl.
                  <div
                    key={index}
                    className={`items-center ${index < breadcrumbs.length - 2 ? "hidden 2xl:flex" : "flex"} ${index === breadcrumbs.length - 1 ? "min-w-0" : "shrink-0"}`}
                  >
                    <BreadcrumbItem className={index === breadcrumbs.length - 1 ? "min-w-0 truncate" : "hidden md:flex shrink-0"}>
                      {index === breadcrumbs.length - 1 ? (
                        <BreadcrumbPage className="text-sm font-bold text-[#2B3674] capitalize">
                          {crumb.label}
                        </BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink
                          href={crumb.path}
                          className="text-sm font-medium text-gray-500 hover:text-[#4318FF] capitalize"
                        >
                          {crumb.label}
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                    {index < breadcrumbs.length - 1 && <BreadcrumbSeparator className="hidden md:flex" />}
                  </div>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
          </Motion.div>

          <Motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-0.5 md:gap-3 shrink-0"
          >
            {/* Header Actions Portal Target */}
            <div id="header-actions" className="flex items-center gap-2"></div>

            {/* Search Pill - Conditionally Rendered */}
            {!isDashboard && (
              <div className="relative hidden md:block bg-[#F4F7FE] rounded-full px-4 py-2 mr-2">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#2B3674]" />
                <input
                  type="text"
                  placeholder="Cari..."
                  value={searchValue}
                  onChange={handleSearchChange}
                  className="pl-8 bg-transparent border-none outline-none text-sm text-[#2B3674] placeholder-gray-400 w-28 focus:w-48 transition-all font-medium"
                />
                {searchValue && (
                  <button type="button"
                    onClick={clearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 hover:bg-gray-200 rounded-full transition-colors"
                  >
                    <X className="h-3 w-3 text-gray-400 hover:text-gray-600" />
                  </button>
                )}
              </div>
            )}

            {/* Mobile search toggle */}
            {isSearchable && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowMobileSearch((v) => !v)}
                aria-label={showMobileSearch ? "Tutup pencarian" : "Cari"}
                aria-expanded={showMobileSearch}
                className={cn(
                  "md:hidden h-10 w-10 rounded-full text-gray-400 hover:text-[#4318FF]",
                  (showMobileSearch || searchValue) && "text-[#4318FF] bg-indigo-50",
                )}
              >
                <Search className="h-5 w-5" />
              </Button>
            )}


            {/* Notification Bell with Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Motion.button
                  whileHover={{ rotate: 15 }}
                  whileTap={{ scale: 0.9 }}
                  aria-label="Notifikasi"
                  className="relative h-10 w-10 flex items-center justify-center rounded-full text-gray-400 hover:text-[#4318FF] transition-colors"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 border-2 border-white"></span>
                    </span>
                  )}
                </Motion.button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                collisionPadding={12}
                className="w-[min(350px,calc(100vw-1.5rem))] rounded-2xl shadow-xl border-none bg-white p-0 overflow-hidden z-[9999]"
              >
                <div className="bg-[#4318FF] px-6 py-4 flex items-center justify-between">
                  <h3 className="text-white font-bold text-lg">Notifikasi</h3>
                  {unreadCount > 0 && (
                    <span className="bg-white/20 text-white text-[10px] px-2 py-0.5 rounded-full backdrop-blur-sm border border-white/30">
                      {unreadCount} Baru
                    </span>
                  )}
                </div>
                <div className="max-h-[min(400px,60dvh)] overflow-y-auto no-scrollbar py-2">
                  {notifications.length > 0 ? (
                    notifications.map((notif, idx) => (
                      <DropdownMenuItem
                        key={idx}
                        className={`px-6 py-4 cursor-pointer focus:bg-gray-50 flex flex-col items-start gap-1 transition-colors relative ${
                          !notif.is_read ? "bg-blue-50/50" : ""
                        }`}
                        onClick={() => handleNotificationClick(notif)}
                      >
                        {!notif.is_read && (
                          <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1 h-8 bg-[#4318FF] rounded-full" />
                        )}
                        <div className="flex items-center justify-between w-full">
                          <span className="text-xs font-bold text-[#4318FF] uppercase tracking-wider">
                            {notif.request_type}
                          </span>
                          <span className="text-[10px] font-medium text-gray-400">
                            {formatDateRelative(notif.time)}
                          </span>
                        </div>
                        <p
                          className={`text-sm ${!notif.is_read ? "font-bold text-[#2B3674]" : "font-medium text-gray-500"}`}
                        >
                          {notif.title}
                        </p>
                      </DropdownMenuItem>
                    ))
                  ) : (
                    <div className="py-12 flex flex-col items-center justify-center text-gray-400">
                      <Bell className="h-10 w-10 mb-3 opacity-20" />
                      <p className="text-sm">Belum ada notifikasi</p>
                    </div>
                  )}
                </div>
                {notifications.length > 0 && (
                  <div className="border-t border-gray-100 p-3 bg-gray-50/50">
                    <Button
                      variant="ghost"
                      className="w-full text-[#4318FF] hover:text-[#4318FF] hover:bg-blue-50 text-xs font-bold rounded-xl"
                      onClick={() => navigate("/admin/pengajuan")}
                    >
                      Lihat Semua Notifikasi
                    </Button>
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>


            {/* Profile Pill */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
              <Motion.div
                whileHover={{ scale: 1.02, backgroundColor: "#F9FAFB" }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-3 cursor-pointer p-1 md:pr-4 rounded-full transition-colors"
              >
                <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                  <AvatarImage
                    src={user.url_photo}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-blue-100 text-[#4318FF] font-bold text-xs">
                    {getInitials(user.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-bold text-[#2B3674] leading-tight truncate max-w-[160px]" title={user.full_name}>
                    {user.full_name}
                  </p>
                  <p className="text-[10px] font-medium text-gray-400 uppercase">
                    Admin
                  </p>
                </div>
              </Motion.div>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-[220px] rounded-2xl shadow-xl border-none bg-white p-0 overflow-hidden font-bold"
              >
                <div className="bg-[#4318FF] px-6 py-4 flex flex-col gap-0.5">
                  <p className="text-white text-sm font-bold truncate">
                    {user.full_name}
                  </p>
                  <p className="text-white/70 text-[10px] uppercase tracking-wider font-medium">
                    Administrator
                  </p>
                </div>
                <div className="p-2">
                  <DropdownMenuItem
                    className="cursor-pointer font-bold text-gray-600 focus:bg-indigo-50 focus:text-[#4318FF] rounded-xl px-4 py-2.5 transition-colors"
                    onClick={() => navigate("/admin/settings")}
                  >
                    <Settings className="mr-3 h-4 w-4 text-gray-400 group-focus:text-[#4318FF]" />
                    <span>Pengaturan Profil</span>
                  </DropdownMenuItem>
                  <a
                    href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <DropdownMenuItem className="cursor-pointer font-bold text-gray-600 focus:bg-indigo-50 focus:text-[#4318FF] rounded-xl px-4 py-2.5 transition-colors">
                      <HelpCircle className="mr-3 h-4 w-4 text-gray-400 group-focus:text-[#4318FF]" />
                      <span>Hubungi Layanan</span>
                    </DropdownMenuItem>
                  </a>
                  <DropdownMenuSeparator className="my-1 bg-gray-100" />
                  <DropdownMenuItem
                    className="cursor-pointer text-red-500 hover:text-white hover:bg-red-500 focus:bg-red-500 focus:text-white font-bold transition-all rounded-xl px-4 py-2.5"
                    onClick={() => setShowLogoutConfirm(true)}
                  >
                    <LogOut className="mr-3 h-4 w-4" />
                    <span>Keluar</span>
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </Motion.div>
          </div>
          {/* Mobile search row */}
          {isSearchable && (showMobileSearch || searchValue) && (
            <div className="md:hidden mt-2 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#2B3674]" />
              <input
                type="text"
                inputMode="search"
                enterKeyHint="search"
                placeholder="Cari..."
                value={searchValue}
                onChange={handleSearchChange}
                autoFocus={showMobileSearch && !searchValue}
                className="w-full h-11 pl-11 pr-11 rounded-full bg-white shadow-sm outline-none text-base text-[#2B3674] placeholder-gray-400 font-medium focus:ring-2 focus:ring-[#4318FF]/20"
              />
              {searchValue && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-full hover:bg-gray-100"
                >
                  <X className="h-4 w-4 text-gray-400" />
                </button>
              )}
            </div>
          )}
        </header>

        {/* Scrollable Content */}
        <Motion.main
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex-1 p-4 lg:p-6 lg:pt-0 pb-20 lg:pb-24"
        >
          {/* Fallback title for pages without their own PageHeader */}
          <h1 className="hidden md:block group-has-[[data-page-header]]/layout:!hidden text-2xl font-bold text-[#2B3674] capitalize mb-6 px-2">
              {breadcrumbs[breadcrumbs.length - 1]?.label === "Admin"
                ? "Dashboard"
                : breadcrumbs[breadcrumbs.length - 1]?.label || "Dashboard"}
          </h1>
          <Outlet
            context={{
              notifications,
              setNotifications,
              handleNotificationClick,
            }}
          />
        </Motion.main>
        
        {/* Admin Chat Assistant Widget */}
        <AdminChatAssistant />
      </div>
      <ConfirmDialog
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={confirmLogout}
        variant="danger"
        title="Konfirmasi Keluar"
        description="Apakah Anda yakin ingin keluar?"
        confirmText="Keluar"
      />
    </div>
  );
};

export default LayoutAdmin;
