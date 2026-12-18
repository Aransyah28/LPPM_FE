"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  PanelLeft,
  Settings,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";

import { getInitialName } from "@/lib/format";
import { cn } from "@/lib/utils";
import { logoutAdmin, useAdminStore } from "@/stores/admin-store";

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
  const currentUser = useAdminStore((state) => state.user);

  const [isKatalogOpen, setIsKatalogOpen] = useState(true);
  const [isTransaksiOpen, setIsTransaksiOpen] = useState(true);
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

  const initials = getInitialName(currentUser?.nama || "Admin UPNVJ") || "AU";

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 flex h-screen flex-col bg-sidebar text-sidebar-foreground select-none transition-all duration-200",
        isCollapsed ? "w-16" : "w-64",
        className
      )}
    >
      {/* Workspace / Brand Block */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center px-2 pt-2",
          isCollapsed ? "justify-center" : "justify-between"
        )}
      >
        {!isCollapsed ? (
          <div className="flex w-full items-center justify-between gap-1.5">
            <Link
              href="/admin"
              className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 transition-colors hover:bg-sidebar-accent/70"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <BookOpen className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-semibold text-sidebar-foreground">
                  UPNVJ Press
                </p>
                <p className="truncate text-xs font-normal text-muted-foreground">
                  LPPM Admin
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleToggleCollapse}
              className="flex size-8 shrink-0 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-sidebar-accent hover:text-sidebar-foreground"
              aria-label="Toggle Collapse"
              aria-expanded={!isCollapsed}
              title="Ciutkan sidebar"
            >
              <PanelLeft className="size-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleToggleCollapse}
            className="flex size-8 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-sidebar-accent hover:text-sidebar-foreground"
            aria-label="Toggle Collapse"
            aria-expanded={!isCollapsed}
            title="Perluas sidebar"
          >
            <PanelLeft className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav aria-label="Menu Admin" className="flex-1 space-y-4 overflow-y-auto px-2 py-3">
        {/* Umum */}
        <div className="space-y-1">
          {!isCollapsed && (
            <p className="px-2 py-1 text-xs font-medium text-muted-foreground">
              Umum
            </p>
          )}
          <Link
            href="/admin"
            title="Dashboard"
            className={cn(
              "flex h-8 items-center gap-2 rounded-md px-2 text-sm transition-colors",
              isCollapsed && "justify-center px-0",
              pathname === "/admin" || pathname === "/admin/"
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "font-normal text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span className="truncate">Dashboard</span>}
          </Link>
        </div>

        {/* Katalog & Publikasi */}
        <div className="space-y-1">
          {!isCollapsed && (
            <button
              type="button"
              onClick={() => setIsKatalogOpen((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-sidebar-foreground"
            >
              <span>Katalog &amp; Publikasi</span>
              {isKatalogOpen ? (
                <ChevronDown className="size-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3.5" aria-hidden="true" />
              )}
            </button>
          )}

          {(isCollapsed || isKatalogOpen) && (
            <div className="space-y-1">
              <Link
                href="/admin/submissions"
                title="Pengajuan Publish"
                className={cn(
                  "flex h-8 items-center gap-2 rounded-md px-2 text-sm transition-colors",
                  isCollapsed && "justify-center px-0",
                  pathname.startsWith("/admin/submissions")
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "font-normal text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <BookOpen className="size-4 shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">Pengajuan Publish</span>}
              </Link>

              <Link
                href="/admin/products"
                title="Kelola Produk"
                className={cn(
                  "flex h-8 items-center gap-2 rounded-md px-2 text-sm transition-colors",
                  isCollapsed && "justify-center px-0",
                  pathname.startsWith("/admin/products")
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "font-normal text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <Package className="size-4 shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">Kelola Produk</span>}
              </Link>

              <Link
                href="/admin/categories"
                title="Kelola Kategori"
                className={cn(
                  "flex h-8 items-center gap-2 rounded-md px-2 text-sm transition-colors",
                  isCollapsed && "justify-center px-0",
                  pathname.startsWith("/admin/categories")
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "font-normal text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <FolderTree className="size-4 shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">Kelola Kategori</span>}
              </Link>
            </div>
          )}
        </div>

        {/* Transaksi & Analitik */}
        <div className="space-y-1">
          {!isCollapsed && (
            <button
              type="button"
              onClick={() => setIsTransaksiOpen((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-sidebar-foreground"
            >
              <span>Transaksi &amp; Analitik</span>
              {isTransaksiOpen ? (
                <ChevronDown className="size-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3.5" aria-hidden="true" />
              )}
            </button>
          )}

          {(isCollapsed || isTransaksiOpen) && (
            <div className="space-y-1">
              <Link
                href="/admin/orders"
                title="Pesanan"
                className={cn(
                  "flex h-8 items-center gap-2 rounded-md px-2 text-sm transition-colors",
                  isCollapsed && "justify-center px-0",
                  pathname.startsWith("/admin/orders")
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "font-normal text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <ShoppingCart className="size-4 shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">Pesanan</span>}
              </Link>

              <Link
                href="/admin/reports"
                title="Laporan"
                className={cn(
                  "flex h-8 items-center gap-2 rounded-md px-2 text-sm transition-colors",
                  isCollapsed && "justify-center px-0",
                  pathname.startsWith("/admin/reports")
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "font-normal text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <TrendingUp className="size-4 shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">Laporan</span>}
              </Link>
            </div>
          )}
        </div>

      </nav>

      {/* Footer Profile, Settings & Logout */}
      <div className="shrink-0 space-y-1 border-t border-sidebar-border p-2">
        <div
          title={currentUser?.nama || "Admin UPNVJ"}
          className={cn(
            "flex h-12 items-center rounded-lg px-2",
            isCollapsed ? "justify-center px-0" : "gap-2.5"
          )}
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground">
            {initials}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium text-sidebar-foreground">
                {currentUser?.nama || "Admin UPNVJ"}
              </p>
              <p className="truncate text-xs font-normal text-muted-foreground">
                {currentUser?.email || "admin@upnvj.ac.id"}
              </p>
            </div>
          )}
        </div>

        <Link
          href="/admin/settings"
          title="Pengaturan"
          className={cn(
            "flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm transition-colors",
            isCollapsed && "justify-center px-0",
            pathname.startsWith("/admin/settings")
              ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
              : "font-normal text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          )}
        >
          <Settings className="size-4 shrink-0" aria-hidden="true" />
          {!isCollapsed && <span className="truncate">Pengaturan</span>}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          title="Keluar"
          className={cn(
            "flex h-8 w-full items-center gap-2 rounded-md border border-rose-200 bg-rose-50/70 px-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-600 hover:text-white dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white",
            isCollapsed && "justify-center px-0"
          )}
        >
          <LogOut className="size-4 shrink-0" aria-hidden="true" />
          {!isCollapsed && <span className="truncate">Keluar</span>}
        </button>
      </div>
    </aside>
  );
}
