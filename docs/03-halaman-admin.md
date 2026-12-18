# 03 — Arsitektur Fitur & Menu Panel Admin + Intake Pengajuan

Seluruh rute `/admin/*` (kecuali `/admin/login`) dilindungi oleh `AdminGuard` di `app/admin/layout.tsx` menggunakan token `sessionStorage` (`lppm-admin-session`), sedangkan formulir `/submissions` bersifat terbuka tanpa guard untuk penerimaan data dari admin publisher ke admin e-commerce.

## Manajemen State Admin (`stores/admin-store.ts`)

- `loadAdminPage(path, signal, force?)` memuat resource secara paralel berdasarkan `getPageRequirements(path)` (`books`, `categories`, `orders`, `submissions`) dengan cache TTL `30_000 ms` (`hasCachedAdminData`).
- Respons `401` / `403` otomatis menghapus sesi admin (`logoutAdmin`).
- Topbar (`h-14`) menampilkan breadcrumb di kiri dan **hanya** tombol tema (`Sun`/`Moon`) di kanan; sidebar memiliki tombol collapse tunggal, grup collapsible (`Katalog & Publikasi`, `Transaksi & Analitik`), kartu akun, `Pengaturan`, dan tombol `Keluar` merah.

## Peta Menu & Halaman Admin

| Route Halaman | Resource `admin-store` | Fitur, Komponen & Endpoint `/api/v1` |
| --- | --- | --- |
| `/admin/login` | — | `AdminGuestGuard` + `useAdminLoginForm` (`lib/auth.ts`) → `loginAdmin` → `POST /auth/admin/login` → redirect default ke `/admin`. Menggunakan palet netral yang seragam tanpa tombol kembali ke etalase. |
| `/admin` | `books`, `categories`, `orders` | Beranda Dashboard (`useAdminDashboard` + `lib/admin/dashboard.ts`): `KpiStatCard` (nominal eksak tanpa pembulatan, mis. `Rp127.500`), `AnalyticsCharts` (`Performa Penjualan` dengan `AdminSegmentedControl` `7 hari`/`30 hari`/`90 hari`), `Ringkasan Pesanan`, `Performa Produk` (`AdminSegmentedControl` tab `Terlaris`/`Terbaru Dipublikasikan`), dan `Akses Cepat`. |
| `/submissions` *(terbuka)* | — | Formulir intake terbuka tanpa `AdminGuard` (`useSubmissionIntake`, `SubmissionSuccessView`, `SubmissionInfoSections`, `AdminFormField`, `AffixInput`, `KeywordTagInput`, `FileAssetRow`, `PdfPreviewDropzone`, `lib/submissions.ts`; memakai gaya `html.admin-theme`). Mengambil kategori dari `GET /categories`, meminta signed URL via `POST /submissions/public/sign-upload`, mengunggah file langsung ke Supabase Storage via `uploadFileToSignedUrl`, lalu mengirim metadata + `aset` ke `POST /submissions/public`. |
| `/admin/submissions` | `submissions` | Daftar Pengajuan Publish (`useAdminSubmissionsList`, `AdminTableToolbar`, `DateRangeFilterDialog`, `lib/admin/submissions.ts`; 15 baris/halaman): search debounce `1,5 detik`, filter rentang tanggal, streaming SSE `/admin/submissions/stream`, dan aksi `Lihat Detail` + `Buat Produk`. |
| `/admin/submissions/[code]` | `submissions` | Detail Pengajuan (`useAdminSubmissionDetail`, `SubmissionInfoSections`, `FileAssetRow`, `DocumentPreviewDialog`, `downloadRemoteFile`): menampilkan `Informasi Karya` 3 kelompok, `Dokumen Preview` (modal + `Unduh`), `Gambar Produk` (`Unduh`), dan tombol `Buat Produk`. |
| `/admin/products` | `books`, `categories` | Kelola Produk (`useAdminProducts`, `AdminSegmentedControl`, `AdminTableToolbar`, `AdminFormField`, `AffixInput`, `ProductFilterDialog`, `lib/admin/{products,selection}.ts`): tab `Semua Katalog`/`Published`/`Archived`/`Diskon`, multi-select diskon massal (`PATCH /admin/books/bulk-discount`), `BookPriceCell`, dan aksi sejajar `Ubah` + `Arsipkan`/`Publikasikan`. |
| `/admin/products/drafts` | `books`, `categories` | Daftar produk `draft` (`useAdminDrafts`, `AdminTableToolbar`, `AdminFormField`, `ProductFilterDialog`, `lib/admin/products.ts`) dengan pencarian debounce, filter kategori/harga, modal edit cepat, dan aksi `Publikasikan`. |
| `/admin/products/new` | `categories`, `submissions` | `useCreateAdminProduct` + `ProductForm` (`AdminFormField`, `AffixInput`, `KeywordTagInput`, `FileAssetRow`, `PdfPreviewDropzone`, `DocumentPreviewDialog`, `lib/admin/product-form.ts`) dengan pre-fill `?submission=<kode>` lalu langsung mempublikasikan via `POST /admin/books`. |
| `/admin/products/[slug]/edit` | `books`, `categories`, `submissions` | `useEditAdminProduct` + `ProductForm` mode ubah (`product-form/*` + shared form/file primitives) melalui `PATCH /admin/books/:id`. |
| `/admin/categories` | `categories` | Kelola Kategori (`useAdminCategories`, `AdminTableToolbar`, `AdminFormField`, `AdminSelectionBar`, `lib/admin/{categories,selection}.ts`): pencarian debounce, dialog tambah/ubah, hapus satuan & massal (`POST /admin/categories/bulk-delete`). |
| `/admin/orders` | `orders` | Daftar Pesanan (`useAdminOrdersList`, `AdminTableToolbar`, `DateRangeFilterDialog`, `lib/admin/orders.ts`; 15 baris/halaman): pencarian debounce, filter rentang tanggal, dan tombol `Detail`. |
| `/admin/orders/[orderNumber]` | `orders` | Detail Pesanan (`useAdminOrderDetail`, `CollapsibleSectionCard`, `InlineStatusCallout`, `lib/admin/orders.ts`): bagian collapsible Pengiriman, Produk, Pembayaran, & Pembeli; *read-only* tanpa ubah status manual dan tanpa UUID `order.id`. |
| `/admin/reports` | `books`, `categories`, `orders` | `useAdminReports`, `AdminTableToolbar`, `ReportPeriodPopover`, `ReportProductModal`, `lib/admin/{charts,report-utils,reports-page}.ts`: popover `Pilih Periode` (`By Template` & `Custom` inline + `Reset`), tombol chip `Status:`, tabel Kontribusi `%`, dan dropdown `Urutkan:`. |
| `/admin/settings` | `user` (profil sesi) | `useAdminSettings` + `AdminSegmentedControl` + `AdminFormField` (`lib/admin/settings.ts`): tab **`Ubah Password`** (`PATCH /profile/password`) dan **`Ubah Email`** (`PATCH /profile/email`). |
