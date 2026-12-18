# 03 — Arsitektur Fitur & Menu Panel Admin + Intake Pengajuan

Seluruh rute `/admin/*` (kecuali `/admin/login`) dilindungi oleh `AdminGuard` di `app/admin/layout.tsx` menggunakan token `sessionStorage` (`lppm-admin-session`), sedangkan formulir `/submissions` bersifat terbuka tanpa guard untuk penerimaan data dari admin publisher ke admin e-commerce.

## Manajemen State Admin (`stores/admin-store.ts`)

- `loadAdminPage(path, signal, force?)` memuat resource secara paralel berdasarkan `getPageRequirements(path)` (`books`, `categories`, `orders`, `submissions`) dengan cache TTL `30_000 ms` (`hasCachedAdminData`).
- Respons `401` / `403` otomatis menghapus sesi admin (`logoutAdmin`).
- Topbar (`h-14`) menampilkan breadcrumb di kiri dan **hanya** tombol tema (`Sun`/`Moon`) di kanan; sidebar memiliki tombol collapse tunggal, grup collapsible (`Katalog & Publikasi`, `Transaksi & Analitik`), kartu akun, `Pengaturan`, dan tombol `Keluar` merah.

## Peta Menu & Halaman Admin

| Route Halaman | Resource `admin-store` | Fitur, Komponen & Endpoint `/api/v1` |
| --- | --- | --- |
| `/admin/login` | — | `AdminGuestGuard` → `loginAdmin` → `POST /auth/admin/login` → redirect default ke `/admin`. Menggunakan palet netral yang seragam tanpa tombol kembali ke etalase. |
| `/admin` | `books`, `categories`, `orders` | Beranda Dashboard: `KpiStatCard` (nominal eksak tanpa pembulatan, mis. `Rp127.500`), `AnalyticsCharts` (`Performa Penjualan` `7 hari` / `30 hari` / `90 hari` monokrom), `Ringkasan Pesanan`, `Performa Produk` (tab `Terlaris` / `Terbaru Dipublikasikan`), dan `Akses Cepat`. |
| `/submissions` *(terbuka)* | — | Formulir intake terbuka tanpa `AdminGuard` (tetap memakai gaya visual `html.admin-theme`). Mengambil kategori aktif dari `GET /categories`, lalu mengirim metadata karya, `Dokumen Preview` (`PDF`), dan `Gambar Produk` (`JPG/PNG/WEBP`) ke `POST /submissions/public` tanpa token admin. |
| `/admin/submissions` | `submissions` | Daftar Pengajuan Publish (15 baris/halaman, tanpa kolom/filter `Status`): `DebouncedSearchInput` (`1,5 detik`), dialog filter rentang tanggal dengan `Reset` merah ghost, streaming SSE real-time `/admin/submissions/stream`, dan aksi sejajar `Lihat Detail` (`outline`) + `Buat Produk` (`default` hitam). |
| `/admin/submissions/[code]` | `submissions` | Detail Pengajuan berdasarkan `kode`: menampilkan `Informasi Karya` dalam 3 sub-kelompok, `Dokumen Preview` (*hug content*, preview modal + `Unduh`), `Gambar Produk` (tombol `Unduh`), dan tombol `Buat Produk` (tanpa dropdown ubah status atau pengunci duplikat). |
| `/admin/products` | `books`, `categories` | Kelola Produk (`Published` & `Archived`, 15 baris/halaman): tab `Semua Katalog` / `Published` / `Archived` / `Diskon`, `DebouncedSearchInput`, `ProductFilterDialog`, multi-select checkbox + `AdminSelectionBar` untuk `Tetapkan Diskon` / `Hapus Diskon` massal (`PATCH /admin/books/bulk-discount`), `BookPriceCell` (harga coret + badge), dan aksi sejajar `Ubah` + `Arsipkan`/`Publikasikan`. |
| `/admin/products/drafts` | `books`, `categories` | Daftar produk `draft` dengan pencarian debounce, filter kategori, serta aksi `Ubah` dan `Publikasikan` (`PATCH /admin/books/:id/status`). |
| `/admin/products/new` | `categories`, `submissions` | `ProductForm` dengan pre-fill opsional `?submission=<kode>`. Mewajibkan gambar produk dan PDF preview, lalu langsung mempublikasikan lewat `POST /admin/books`. |
| `/admin/products/[slug]/edit` | `books`, `categories`, `submissions` | `ProductForm` mode ubah untuk metadata, diskon (`originalPrice` & `discountLabel`), gambar produk, dan PDF preview melalui `PATCH /admin/books/:id`. |
| `/admin/categories` | `categories` | Kelola Kategori (15 baris/halaman, tanpa label penghitung `"n kategori"`): pencarian debounce, dialog tambah/ubah, multi-select checkbox + `AdminSelectionBar` (`Hapus Terpilih` via `POST /admin/categories/bulk-delete`), dan aksi `Ubah` / `Hapus`. |
| `/admin/orders` | `orders` | Daftar Pesanan (15 baris/halaman, tanpa badge `"Mode pemantauan"`, tanpa kolom `Status`, tanpa filter status): pencarian debounce, filter rentang tanggal, dan tombol `Detail`. |
| `/admin/orders/[orderNumber]` | `orders` | Detail Pesanan berbasis `orderNumber`: menampilkan item, rekonsiliasi biaya, informasi pembeli, pembayaran VA, dan kronologi pengiriman. Sepenuhnya *read-only* tanpa kontrol ubah status manual dan tanpa menampilkan UUID internal `order.id`. |
| `/admin/reports` | `books`, `categories`, `orders` | `useAdminReport` + `lib/admin/report-utils.ts`: popover `Pilih Periode` (`By Template`: `7 Hari Terakhir`, `30 Hari Terakhir`, `Tahun Ini`; `Custom`: input tanggal inline) + `Reset` merah ghost; tabel `Performa Produk` dan `Performa Kategori` menampilkan `Kontribusi` dalam persentase saja dan dropdown `Urutkan:`. |
| `/admin/settings` | `user` (profil sesi) | Tab menu **`Ubah Password`** (`PATCH /profile/password`) dan **`Ubah Email`** (`PATCH /profile/email` dengan verifikasi password saat ini). |
