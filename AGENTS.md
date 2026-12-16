<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# LPPM-FE Agent Guidelines

Untuk gambaran arsitektur menyeluruh (koneksi BE/DB, skema, storage, dan riwayat perubahan), baca `../SSoT.md`, `../AGENTS.md`, `README.md`, dan `docs/DATA-DAN-HALAMAN.md`.

## Konvensi Utama
- **Base API & Route Bahasa Inggris:** `lib/api.ts` mengarah ke `NEXT_PUBLIC_API_URL` (fallback `http://localhost:8000/api/v1`; lokal `.env.local` menggunakan `http://localhost:8001/api/v1`). Seluruh URL App Router memakai bahasa Inggris dengan identifier ramah baca (`slug`, `kode`, `orderNumber`).
- **Auth Admin vs Shop:** Admin memakai `sessionStorage` (`lppm-admin-session` di `stores/admin-store.ts`, default pasca-login menuju `/admin`), sedangkan pembeli toko memakai `localStorage` (`lppm-auth-token` di `lib/api.ts` dan `stores/auth-store.ts`).
- **Navigasi & Cache Admin:** `components/guards/admin-guard.tsx` memakai `hasCachedAdminData` agar perpindahan menu dengan data berumur `< 30 detik` (`CACHE_TTL_MS = 30_000`) tidak memblokir UI dengan `<AdminContentSkeleton />`.
- **Tema, Topbar & Sidebar Admin (`app/globals.css`, `components/app-providers.tsx`, `app/admin/layout.tsx`, `components/admin/admin-sidebar.tsx`):**
  - Kelas `html.admin-theme` (`font-size: 90%`, font `Inter`, palet netral slate + dark mode via `next-themes`) dikelola secara terpusat di `AppProviders` (`components/app-providers.tsx`) untuk seluruh `/admin/*` dan `/submissions` agar tidak terhapus saat transisi *client-side* antar-halaman. Fokus responsif area admin hanya **Desktop & Tablet**.
  - **Topbar (`h-14`)**: kiri menampilkan breadcrumb; kanan **hanya** menampilkan tombol pengubah tema (`Sun`/`Moon`) — tanpa tombol collapse duplikat, tanpa ikon pengaturan, dan tanpa avatar profil.
  - **Sidebar (`w-64` / `w-16` collapsed)**: satu-satunya tombol collapse/expand berada di header sidebar (saat collapsed, logo disembunyikan); grup `Katalog & Publikasi` dan `Transaksi & Analitik` mendukung collapse/expand level grup; footer berisi kartu akun, `Pengaturan`, dan tombol `Keluar` merah (`text-destructive`).
- **Tipografi, Tabel, Tombol & Paginasi:**
  - Judul halaman (`<h1>` di `AdminPageHeader`, `/admin/login`, `/submissions`) dan angka KPI (`KpiStatCard`, total `Performa Penjualan`): `text-xl leading-7 font-bold tracking-tight`. Judul section/kartu: `text-base font-semibold`.
  - Tabel menggunakan bobot huruf regular (`font-normal`) dan warna teks seragam (`text-foreground`) pada header maupun sel, tanpa zebra striping, serta menampilkan seluruh tombol aksi baris secara sejajar langsung (tanpa menu dropdown `...`).
  - Header/label field berwarna hitam (`text-foreground`), placeholder abu-abu (`text-muted-foreground`), dan teks input terisi berwarna hitam.
  - Tombol memakai kontras tegas (`default` hitam solid untuk tab/pill aktif & CTA utama seperti `Buat Produk`/`Kelola pesanan`, `outline` untuk `Ubah`/`Arsipkan`/`Lihat Detail`, merah `ghost` untuk `Reset`, dan `destructive` untuk aksi hapus berbahaya).
  - Format mata uang seragam tanpa spasi dan tanpa pembulatan: `Rp127.500` (`tabular-nums`).
  - Paginasi (`AdminPagination`) tetap **`15` baris per halaman** tanpa pemilih jumlah baris, dengan teks seragam `"Menampilkan n dari m <item>"`.
  - Pencarian di halaman admin menggunakan `DebouncedSearchInput` (`delayMs = 1500`, tanpa ikon tunggu).
- **Alur Produk & Pengajuan:**
  - `/admin/submissions` dan `/admin/orders` tidak memakai kolom maupun filter `Status` (filter dikemas dalam dialog `Filter` rentang tanggal).
  - `Buat Produk` (`/admin/products/new`) langsung mempublikasikan buku (`status: "published"` → redirect ke `/admin/products`), serta mendukung unggahan/prefill **`Dokumen Preview`** (`POST /admin/uploads/product-preview`) bersama `Ubah Produk` (`/admin/products/[slug]/edit`).
- **Git Remote:** Push hanya ke `origin` branch `main` (`https://github.com/masuden0000/hr41-LPPM.git`), jangan ke `upstream` kecuali diminta.
- **Verifikasi Sebelum Selesai:** `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.
