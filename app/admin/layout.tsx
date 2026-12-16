"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminGuard } from "@/components/guards/admin-guard";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { cn } from "@/lib/utils";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // If on login page, render clean page without AdminGuard & Sidebar
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const getBreadcrumb = () => {
    if (pathname === "/admin" || pathname === "/admin/") {
      return (
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-900">Dashboard</span>
        </div>
      );
    }
    if (pathname.includes("/admin/reports")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-slate-600">Analitik</span>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Laporan</span>
        </div>
      );
    }
    if (pathname.startsWith("/admin/orders/")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-slate-600">Transaksi</span>
          <span className="text-slate-300">/</span>
          <Link href="/admin/orders" className="text-slate-600 hover:text-slate-900 transition-colors">
            Pesanan
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Detail Pesanan</span>
        </div>
      );
    }
    if (pathname.includes("/admin/orders")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-slate-600">Transaksi</span>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Pesanan</span>
        </div>
      );
    }
    if (pathname.includes("/admin/settings")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-slate-600">Akun</span>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Pengaturan</span>
        </div>
      );
    }
    if (pathname.includes("/admin/submissions/")) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/submissions" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <Link href="/admin/submissions" className="text-slate-600 hover:text-slate-900 transition-colors">
            Pengajuan Publish
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Detail</span>
        </div>
      );
    }
    if (/^\/admin\/products\/[^/]+\/edit/.test(pathname)) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/products" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <Link href="/admin/products" className="text-slate-600 hover:text-slate-900 transition-colors">
            Kelola Produk
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Ubah Produk</span>
        </div>
      );
    }
    if (pathname === "/admin/products/new") {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/products" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <Link href="/admin/products" className="text-slate-600 hover:text-slate-900 transition-colors">
            Kelola Produk
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Buat Produk</span>
        </div>
      );
    }
    if (pathname === "/admin/products/drafts") {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/products" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <Link href="/admin/products" className="text-slate-600 hover:text-slate-900 transition-colors">
            Kelola Produk
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Draft Produk</span>
        </div>
      );
    }
    if (pathname.includes("/admin/products")) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/products" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Kelola Produk</span>
        </div>
      );
    }
    if (pathname.includes("/admin/categories")) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/categories" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Kelola Kategori</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2">
        <Link href="/admin/submissions" className="text-slate-600 hover:text-slate-900 transition-colors">
          Katalog & Publikasi
        </Link>
        <span className="text-slate-300">/</span>
        <span className="font-medium text-slate-900">Pengajuan Publish</span>
      </div>
    );
  };

  return (
    <AdminGuard
      renderShell={(mainContent) => (
        <div className="min-h-screen bg-[#f8fafc]">
          {/* Fixed Full-Height Admin Sidebar */}
          <AdminSidebar
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          />

          {/* Main Content Area offset for fixed sidebar */}
          <div
            className={cn(
              "flex min-h-screen flex-1 flex-col transition-all duration-200",
              isSidebarCollapsed ? "pl-20" : "pl-64"
            )}
          >
            {/* Top Bar */}
            <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/95 px-6 backdrop-blur-xs sm:px-8">
              <div className="text-xs font-normal text-slate-600">
                {getBreadcrumb()}
              </div>
            </header>

            {/* Dynamic Page Body */}
            <main className="flex-1 p-6 sm:p-8">
              {mainContent}
            </main>
          </div>
        </div>
      )}
    >
      {children}
    </AdminGuard>
  );
}

