"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, PanelLeft, Settings, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminGuard } from "@/components/guards/admin-guard";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getInitialName } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAdminStore } from "@/stores/admin-store";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const currentUser = useAdminStore((state) => state.user);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("admin-theme");
    return () => {
      root.classList.remove("admin-theme");
    };
  }, []);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const getBreadcrumb = () => {
    if (pathname === "/admin" || pathname === "/admin/") {
      return (
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">Dashboard</span>
        </div>
      );
    }
    if (pathname.includes("/admin/reports")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Analitik</span>
          <span className="text-border">/</span>
          <span className="font-medium text-foreground">Laporan</span>
        </div>
      );
    }
    if (pathname.startsWith("/admin/orders/")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Transaksi</span>
          <span className="text-border">/</span>
          <Link href="/admin/orders" className="text-muted-foreground transition-colors hover:text-foreground">
            Pesanan
          </Link>
          <span className="text-border">/</span>
          <span className="font-medium text-foreground">Detail Pesanan</span>
        </div>
      );
    }
    if (pathname.includes("/admin/orders")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Transaksi</span>
          <span className="text-border">/</span>
          <span className="font-medium text-foreground">Pesanan</span>
        </div>
      );
    }
    if (pathname.includes("/admin/settings")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Akun</span>
          <span className="text-border">/</span>
          <span className="font-medium text-foreground">Pengaturan</span>
        </div>
      );
    }
    if (pathname.includes("/admin/submissions/")) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/submissions" className="text-muted-foreground transition-colors hover:text-foreground">
            Katalog &amp; Publikasi
          </Link>
          <span className="text-border">/</span>
          <Link href="/admin/submissions" className="text-muted-foreground transition-colors hover:text-foreground">
            Pengajuan Publish
          </Link>
          <span className="text-border">/</span>
          <span className="font-medium text-foreground">Detail</span>
        </div>
      );
    }
    if (/^\/admin\/products\/[^/]+\/edit/.test(pathname)) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/products" className="text-muted-foreground transition-colors hover:text-foreground">
            Katalog &amp; Publikasi
          </Link>
          <span className="text-border">/</span>
          <Link href="/admin/products" className="text-muted-foreground transition-colors hover:text-foreground">
            Kelola Produk
          </Link>
          <span className="text-border">/</span>
          <span className="font-medium text-foreground">Ubah Produk</span>
        </div>
      );
    }
    if (pathname === "/admin/products/new") {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/products" className="text-muted-foreground transition-colors hover:text-foreground">
            Katalog &amp; Publikasi
          </Link>
          <span className="text-border">/</span>
          <Link href="/admin/products" className="text-muted-foreground transition-colors hover:text-foreground">
            Kelola Produk
          </Link>
          <span className="text-border">/</span>
          <span className="font-medium text-foreground">Buat Produk</span>
        </div>
      );
    }
    if (pathname === "/admin/products/drafts") {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/products" className="text-muted-foreground transition-colors hover:text-foreground">
            Katalog &amp; Publikasi
          </Link>
          <span className="text-border">/</span>
          <Link href="/admin/products" className="text-muted-foreground transition-colors hover:text-foreground">
            Kelola Produk
          </Link>
          <span className="text-border">/</span>
          <span className="font-medium text-foreground">Draft Produk</span>
        </div>
      );
    }
    if (pathname.includes("/admin/products")) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/products" className="text-muted-foreground transition-colors hover:text-foreground">
            Katalog &amp; Publikasi
          </Link>
          <span className="text-border">/</span>
          <span className="font-medium text-foreground">Kelola Produk</span>
        </div>
      );
    }
    if (pathname.includes("/admin/categories")) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/categories" className="text-muted-foreground transition-colors hover:text-foreground">
            Katalog &amp; Publikasi
          </Link>
          <span className="text-border">/</span>
          <span className="font-medium text-foreground">Kelola Kategori</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2">
        <Link href="/admin/submissions" className="text-muted-foreground transition-colors hover:text-foreground">
          Katalog &amp; Publikasi
        </Link>
        <span className="text-border">/</span>
        <span className="font-medium text-foreground">Pengajuan Publish</span>
      </div>
    );
  };

  const isDark = resolvedTheme === "dark";
  const initials = getInitialName(currentUser?.nama || "Admin UPNVJ") || "AU";

  return (
    <AdminGuard
      renderShell={(mainContent) => (
        <div className="min-h-screen bg-sidebar text-foreground">
          <AdminSidebar
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          />

          <div
            className={cn(
              "min-h-screen py-2 pr-2 transition-all duration-200",
              isSidebarCollapsed ? "pl-16" : "pl-64"
            )}
          >
            <div className="flex min-h-[calc(100vh-1rem)] min-w-0 flex-col rounded-xl border border-border bg-background shadow-xs">
              {/* Topbar (~56px) */}
              <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 rounded-t-xl border-b border-border bg-background/95 px-4 backdrop-blur-xs sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setIsSidebarCollapsed((prev) => !prev)}
                    aria-label="Toggle Collapse"
                    aria-expanded={!isSidebarCollapsed}
                    title={isSidebarCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
                    className="size-8 rounded-md text-muted-foreground hover:text-foreground"
                  >
                    <PanelLeft className="size-4" aria-hidden="true" />
                  </Button>
                  <Separator orientation="vertical" className="h-4" />
                  <nav aria-label="Breadcrumb" className="truncate text-sm">
                    {getBreadcrumb()}
                  </nav>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setTheme(isDark ? "light" : "dark")}
                    aria-label="Ubah tema"
                    title="Ubah tema"
                    className="size-8 rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <Sun className="hidden size-4 dark:block" aria-hidden="true" />
                    <Moon className="size-4 dark:hidden" aria-hidden="true" />
                  </Button>

                  <Link
                    href="/admin/settings"
                    aria-label="Pengaturan Akun"
                    title="Pengaturan"
                    className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Settings className="size-4" aria-hidden="true" />
                  </Link>

                  <div
                    className="ml-1 flex size-8 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground"
                    title={currentUser?.nama || "Admin UPNVJ"}
                  >
                    {initials}
                  </div>
                </div>
              </header>

              {/* Main Page Body */}
              <main className="min-w-0 flex-1 p-6">{mainContent}</main>
            </div>
          </div>
        </div>
      )}
    >
      {children}
    </AdminGuard>
  );
}
