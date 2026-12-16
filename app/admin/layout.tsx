"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminGuard } from "@/components/guards/admin-guard";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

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
    if (pathname.includes("/admin/laporan")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-slate-600">Analitik</span>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Laporan</span>
        </div>
      );
    }
    if (pathname.startsWith("/admin/pesanan/")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-slate-600">Transaksi</span>
          <span className="text-slate-300">/</span>
          <Link href="/admin/pesanan" className="text-slate-600 hover:text-slate-900 transition-colors">
            Pesanan
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Detail Pesanan</span>
        </div>
      );
    }
    if (pathname.includes("/admin/pesanan")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-slate-600">Transaksi</span>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Pesanan</span>
        </div>
      );
    }
    if (pathname.includes("/admin/pengaturan")) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-slate-600">Akun</span>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Pengaturan</span>
        </div>
      );
    }
    if (pathname.includes("/admin/pengajuan/")) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/pengajuan" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <Link href="/admin/pengajuan" className="text-slate-600 hover:text-slate-900 transition-colors">
            Pengajuan Publish
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Detail</span>
        </div>
      );
    }
    if (pathname.includes("/admin/produk/ubah")) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/produk" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <Link href="/admin/produk" className="text-slate-600 hover:text-slate-900 transition-colors">
            Kelola Produk
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Ubah Produk</span>
        </div>
      );
    }
    if (pathname === "/admin/produk/buat") {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/produk" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <Link href="/admin/produk" className="text-slate-600 hover:text-slate-900 transition-colors">
            Kelola Produk
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Buat Produk</span>
        </div>
      );
    }
    if (pathname === "/admin/produk/draft") {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/produk" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <Link href="/admin/produk" className="text-slate-600 hover:text-slate-900 transition-colors">
            Kelola Produk
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Draft Produk</span>
        </div>
      );
    }
    if (pathname.includes("/admin/produk")) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/produk" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Kelola Produk</span>
        </div>
      );
    }
    if (pathname.includes("/admin/kategori")) {
      return (
        <div className="flex items-center gap-2">
          <Link href="/admin/kategori" className="text-slate-600 hover:text-slate-900 transition-colors">
            Katalog & Publikasi
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900">Kelola Kategori</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2">
        <Link href="/admin/pengajuan" className="text-slate-600 hover:text-slate-900 transition-colors">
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
        <div className="flex min-h-screen bg-[#f8fafc]">
          {/* Fixed/Sticky Admin Sidebar */}
          <AdminSidebar />

          {/* Main Content Area */}
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Top Bar */}
            <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-6 sm:px-8">
              <div className="text-xs font-normal text-slate-600">
                {getBreadcrumb()}
              </div>
            </header>

            {/* Dynamic Page Body */}
            <main className="flex-1 overflow-y-auto p-6 sm:p-8">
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

