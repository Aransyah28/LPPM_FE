"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderTree,
  LayoutDashboard,
  Library,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";

import { logoutAdmin, useAdminStore } from "@/stores/admin-store";
import { cn } from "@/lib/utils";

interface AdminSidebarProps {
  className?: string;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function AdminSidebar({
  className,
  isCollapsed: controlledCollapsed,
  onToggleCollapse,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const currentUser = useAdminStore(state => state.user);

  const [isKatalogOpen, setIsKatalogOpen] = useState(true);
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const isCollapsed = controlledCollapsed ?? internalCollapsed;

  const handleToggleCollapse = () => {
    if (onToggleCollapse) {
      onToggleCollapse();
    } else {
      setInternalCollapsed((prev) => !prev);
    }
  };

  const handleLogout = () => {
    logoutAdmin();
    router.replace("/admin/login");
  };

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 flex h-screen flex-col border-r border-slate-200/80 bg-white select-none transition-all duration-200",
        isCollapsed ? "w-20" : "w-64",
        className
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-16 items-center border-b border-slate-100",
          isCollapsed ? "justify-center px-3" : "justify-between px-5"
        )}
      >
        {!isCollapsed && (
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <BookOpen className="size-5" />
            </div>
            <div className="leading-tight truncate">
              <p className="truncate text-sm font-medium text-slate-900">UPNVJ Press</p>
              <p className="truncate text-xs font-normal text-slate-600">Admin E-Commerce</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleToggleCollapse}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors shrink-0"
          aria-label="Toggle Collapse"
          aria-expanded={!isCollapsed}
          title={isCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="size-4" />
          ) : (
            <ChevronLeft className="size-4" />
          )}
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {/* Dashboard */}
        <Link
          href="/admin"
          title="Dashboard"
          className={cn(
            "flex items-center rounded-lg py-2 text-xs font-medium transition-colors",
            isCollapsed ? "justify-center px-2" : "gap-3 px-3",
            pathname === "/admin" || pathname === "/admin/"
              ? "bg-blue-50 text-blue-600"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          )}
        >
          <LayoutDashboard className="size-4 shrink-0" />
          {!isCollapsed && <span>Dashboard</span>}
        </Link>

        {/* Katalog & Publikasi Section */}
        <div className="pt-2">
          {!isCollapsed && (
            <button
              type="button"
              onClick={() => setIsKatalogOpen(!isKatalogOpen)}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Library className="size-4 text-slate-500" />
                <span>Katalog &amp; Publikasi</span>
              </div>
              {isKatalogOpen ? (
                <ChevronDown className="size-3.5 text-slate-400" />
              ) : (
                <ChevronRight className="size-3.5 text-slate-400" />
              )}
            </button>
          )}

          {(isCollapsed || isKatalogOpen) && (
            <div
              className={cn(
                "space-y-1",
                isCollapsed ? "mt-0" : "ml-4 mt-1 border-l border-slate-100 pl-3"
              )}
            >
              <Link
                href="/admin/submissions"
                title="Pengajuan Publish"
                className={cn(
                  "flex items-center rounded-lg py-2 text-xs font-medium transition-colors",
                  isCollapsed ? "justify-center px-2" : "gap-2.5 px-3",
                  pathname.startsWith("/admin/submissions")
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <BookOpen className={cn("shrink-0", isCollapsed ? "size-4" : "size-3.5")} />
                {!isCollapsed && <span>Pengajuan Publish</span>}
              </Link>

              <Link
                href="/admin/products"
                title="Kelola Produk"
                className={cn(
                  "flex items-center rounded-lg py-2 text-xs font-medium transition-colors",
                  isCollapsed ? "justify-center px-2" : "gap-2.5 px-3",
                  pathname.startsWith("/admin/products")
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <Package className={cn("shrink-0", isCollapsed ? "size-4" : "size-3.5")} />
                {!isCollapsed && <span>Kelola Produk</span>}
              </Link>

              <Link
                href="/admin/categories"
                title="Kelola Kategori"
                className={cn(
                  "flex items-center rounded-lg py-2 text-xs font-medium transition-colors",
                  isCollapsed ? "justify-center px-2" : "gap-2.5 px-3",
                  pathname.startsWith("/admin/categories")
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <FolderTree className={cn("shrink-0", isCollapsed ? "size-4" : "size-3.5")} />
                {!isCollapsed && <span>Kelola Kategori</span>}
              </Link>
            </div>
          )}
        </div>

        {/* Other Sections */}
        <div className="pt-2 space-y-1">
          <Link
            href="/admin/orders"
            title="Pesanan"
            className={cn(
              "flex items-center rounded-lg py-2 text-xs font-medium transition-colors",
              isCollapsed ? "justify-center px-2" : "gap-3 px-3",
              pathname.startsWith("/admin/orders")
                ? "bg-blue-50 text-blue-600"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <ShoppingCart className="size-4 shrink-0" />
            {!isCollapsed && <span>Pesanan</span>}
          </Link>

          <Link
            href="/admin/reports"
            title="Laporan"
            className={cn(
              "flex items-center rounded-lg py-2 text-xs font-medium transition-colors",
              isCollapsed ? "justify-center px-2" : "gap-3 px-3",
              pathname.startsWith("/admin/reports")
                ? "bg-blue-50 text-blue-600"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <TrendingUp className="size-4 shrink-0" />
            {!isCollapsed && <span>Laporan</span>}
          </Link>
        </div>
      </div>

      {/* User Footer Profile & Settings/Logout */}
      <div className="border-t border-slate-100 p-3 pb-10 space-y-1">
        {/* Profile Card */}
        <div
          title={currentUser?.nama || "Admin UPNVJ"}
          className={cn(
            "flex items-center rounded-lg p-2 hover:bg-slate-50",
            isCollapsed ? "justify-center" : "gap-2.5"
          )}
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-medium text-white">
            AU
          </div>
          {!isCollapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-medium text-slate-900">
                {currentUser?.nama || "Admin UPNVJ"}
              </p>
              <p className="truncate text-xs font-normal text-slate-600">
                {currentUser?.email || "admin@upnvj.ac.id"}
              </p>
            </div>
          )}
        </div>

        {/* Pengaturan */}
        <Link
          href="/admin/settings"
          title="Pengaturan"
          className={cn(
            "flex w-full items-center rounded-lg px-2 py-2 text-xs font-medium transition-colors",
            isCollapsed ? "justify-center" : "gap-3",
            pathname.startsWith("/admin/settings")
              ? "bg-blue-50 text-blue-600"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          )}
        >
          <Settings className="size-4 shrink-0 text-slate-500" />
          {!isCollapsed && <span>Pengaturan</span>}
        </Link>

        {/* Keluar */}
        <button
          type="button"
          onClick={handleLogout}
          title="Keluar"
          className={cn(
            "flex w-full items-center rounded-lg px-2 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors",
            isCollapsed ? "justify-center" : "gap-3"
          )}
        >
          <LogOut className="size-4 shrink-0 text-rose-600" />
          {!isCollapsed && <span>Keluar</span>}
        </button>
      </div>
    </aside>
  );
}

