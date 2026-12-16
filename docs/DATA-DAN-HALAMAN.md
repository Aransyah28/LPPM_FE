# Peta Data dan Halaman Frontend

Dokumen ini memetakan seluruh route halaman App Router di `LPPM-FE`, sumber state/API yang dipakai, serta batasan alur saat ini. Mulai dari [README](../README.md) dan [SSoT workspace](../../SSoT.md). Seluruh nama endpoint backend di bawah berada di bawah prefix **`/api/v1`**.

## Aliran umum

```text
Halaman / komponen
  → Zustand store atau apiRequest (lib/api.ts)
  → Bearer token + HTTP (/api/v1/*) → LPPM-BE → Supabase PostgreSQL / Storage
  ← JSON terserialisasi / error ← serializer BE
  → state store → render UI
```

`apiRequest` menormalisasi respons HTTP menjadi `{ ok, data, message, status, meta }`. Panel admin meneruskan token sesi dari `sessionStorage` secara eksplisit melalui `adminRequest` di `stores/admin-store.ts`.

## Penyimpanan dan sumber data

| State / Store | Penyimpanan & masa hidup | Catatan perilaku |
| --- | --- | --- |
| Auth toko (`auth-store`) | `localStorage` (`lppm-auth-v1` & `lppm-auth-token`) | Login, registrasi, lupa password/OTP, profil, dan alamat terhubung ke endpoint `/auth/*`, `/profile*`, dan `/addresses*`. `ensureValidSession()` memvalidasi keberadaan JWT (`getAuthToken`) dan `/auth/me` saat inisialisasi sesi guard agar state `localStorage` yang kedaluwarsa otomatis dibersihkan. |
| Admin (`admin-store`) | Memori proses tab + token `lppm-admin-session` di `sessionStorage` | `loadAdminPage` memuat resource sesuai `getPageRequirements(path)` dengan cache TTL `30_000 ms` (`hasCachedAdminData`). Pada respons `401`/`403`, sesi otomatis dihapus (`logoutAdmin`). |
| Katalog toko (`catalog-store`) | `localStorage` (fallback data awal `BOOK_LIST` / `CATEGORY_LIST`) | `/dashboard` dan `/catalog` mengambil `GET /books?limit=100` dan `GET /categories` saat mount; `/catalog` memfilter buku `published` di sisi klien. |
| Keranjang (`cart-store`) | `localStorage` (`lppm-cart`) | Operasi tambah/ubah/hapus item di sisi toko masih bersifat lokal di browser (belum memanggil `/cart` BE). |
| Pesanan toko (`order-store`) | `localStorage` (`lppm-order-v2`, diinisialisasi dengan `INITIAL_MOCK_ORDERS`) | Checkout membuat pesanan nyata via `POST /orders` dan konfirmasi VA memanggil `POST /orders/:id/pay`. Fungsi `fetchOrders` tersedia di store tetapi belum dipanggil otomatis saat membuka `/orders`. |
| Profil (`profile-store`) | Memori + delegasi ke `auth-store` | Perubahan profil (`PATCH /profile`) dan password (`PATCH /profile/password`) dikirim berurutan. |
| Pengajuan lama (`submission-store`) | `localStorage` (legacy prototipe pembeli) | Tidak digunakan oleh panel admin maupun formulir publik `/submissions`. Admin menggunakan `admin-store`, sedangkan `/submissions` memanggil API langsung. |

## Sumber data dan perilaku per halaman

### 1. Halaman Publik & Pembeli (`app/`, `app/(auth)/`, `app/(shop)/`, `app/submissions/`)

| Route Halaman | Sumber data, endpoint, dan perilaku utama |
| --- | --- |
| `/` | Mengarahkan seluruh pengunjung (tamu maupun pengguna login) langsung ke `/dashboard` sebagai endpoint awal publik. |
| `/login`, `/register` | Memanggil `POST /auth/login` atau `POST /auth/register`, menyimpan profil user dan `lppm-auth-token`, dengan state loading tombol submit serta `GuestGuard` tervalidasi JWT (`/auth/me`). |
| `/forgot-password`, `/verify-otp`, `/reset-password` | Menjalankan alur `POST /auth/forgot-password` → `POST /auth/verify-otp` → `POST /auth/reset-password` dengan tombol kembali ikon `BackNavLink` serta state loading tombol submit. |
| `/dashboard` | Terbuka untuk publik tanpa login (`ShopRouteGuard` whitelist); memuat katalog terbaru via `GET /books?limit=100` dan `GET /categories` ke `catalog-store`. |
| `/catalog` | Terbuka untuk publik tanpa login (`ShopRouteGuard` whitelist); memuat `GET /books?limit=100` & `GET /categories` saat mount dan menampilkan buku `published` dengan pencarian, filter kategori, serta pengurutan (`lib/discounts.ts`). Tambah ke keranjang saat belum login mengarahkan ke `/login`. |
| `/catalog/[slug]` | Terbuka untuk publik tanpa login (`ShopRouteGuard` whitelist); memuat buku via `fetchBooks()` jika perlu lalu mencari berdasarkan `slug` (atau `id`). Tombol tambah ke keranjang mengarahkan tamu ke `/login`, atau menambahkan ke `cart-store` bila sudah login. |
| `/cart` | Membaca item keranjang dari `cart-store` dan mencocokkan detail buku dari `catalog-store`. |
| `/checkout` | Menggabungkan alamat pengguna (`auth-store`) dan item keranjang (`cart-store` + `catalog-store`), lalu menyimpan pilihan alamat checkout ke `order-store`. |
| `/payment` | Mengirim alamat checkout, metode pembayaran (`BCA_VA`/`BNI_VA`/`BRI_VA`), dan daftar item ke `POST /orders`, menyimpan pesanan ke `order-store`, lalu mengosongkan `cart-store`. |
| `/payment/virtual-account` | Menampilkan instruksi VA berdasarkan `?orderId=...` dari `order-store`; konfirmasi bayar memanggil `markOrderPaid` (`POST /orders/:id/pay`) dan mengarahkan ke `/payment/success` (saat ini navigasi dilakukan langsung saat aksi dipicu). |
| `/payment/success` | Menampilkan ringkasan keberhasilan berdasarkan `?orderId=...` dari `order-store`. |
| `/orders` | Halaman lacak pesanan pembeli; membaca `order-store` dan `catalog-store` di browser. |
| `/profile` | Menampilkan dan memperbarui profil, password, serta daftar alamat pembeli lewat `profile-store` / `auth-store`. |
| `/submissions` | Formulir pengajuan publik tanpa login dengan tema `html.admin-theme` (`90%` scale). Mengambil daftar kategori aktif dari `GET /categories`, lalu mengirim metadata karya, daftar penulis, kata kunci, **Dokumen Preview** (`isPreview: true`, **khusus `PDF`**), dan **Gambar Produk** (`JPG/PNG/WEBP`) dalam base64 ke `POST /submissions/public` (disimpan ke bucket Supabase Storage `pengajuan-media`). |

### 2. Halaman Panel Admin (`app/admin/*` — tema `html.admin-theme` skala `90%`)

Seluruh route di bawah (kecuali `/admin/login`) dilindungi oleh `AdminGuard` di `app/admin/layout.tsx`. Topbar menampilkan breadcrumb di kiri dan **hanya** tombol tema (`Sun`/`Moon`) di kanan; sidebar menampilkan satu tombol collapse di header sidebar, grup collapsible (`Katalog & Publikasi`, `Transaksi & Analitik`), serta footer berisi profil akun, `Pengaturan`, dan tombol `Keluar` merah.

| Route Halaman | Resource `admin-store` | Endpoint & perilaku utama |
| --- | --- | --- |
| `/admin/login` | — | `loginAdmin` → `POST /auth/admin/login` → simpan token ke `sessionStorage` → redirect default ke `/admin`. Menggunakan palet netral yang seragam dengan beranda admin, tanpa tombol kembali ke etalase. |
| `/admin` | `books`, `categories`, `orders` | Beranda Dashboard: kartu KPI tanpa pembulatan (`Rp127.500`), `Performa Penjualan` (`7 hari` / `30 hari` / `90 hari`, grafik monokrom), `Ringkasan Pesanan`, `Performa Produk` (1 kartu full-width bertab `Terlaris` / `Terbaru Dipublikasikan`), dan `Akses Cepat`. |
| `/admin/submissions` | `submissions` | Daftar Pengajuan Publish (15 baris/halaman, tanpa kolom `Status`). Dilengkapi `DebouncedSearchInput` (`1,5 detik`), dialog `Filter` rentang tanggal (tanpa filter status) dengan tombol `Reset` merah ghost, sinkronisasi SSE `/admin/submissions/stream`, serta aksi baris sejajar `Lihat Detail` (`outline`) dan `Buat Produk` (`default` hitam). |
| `/admin/submissions/[code]` | `submissions` | Detail Pengajuan berdasarkan `kode` (mis. `DUMMY-SUB-001`). Menampilkan `Informasi Karya` dalam 3 sub-kelompok rapi, `Dokumen Preview` (*hug content*, modal `Preview` PDF + `Unduh`), `Gambar Produk` (tombol `Unduh` saja), dan aksi `Buat Produk` tanpa kontrol ubah status atau pengunci produk duplikat. |
| `/admin/products` | `books`, `categories` | Kelola Produk (`Published` & `Archived`, 15 baris/halaman): tab `Semua Katalog` / `Published` / `Archived` / `Diskon`, pencarian debounce `1,5 detik`, `ProductFilterDialog`, multi-select checkbox untuk `Tetapkan Diskon` / `Hapus Diskon` massal (`PATCH /admin/books/bulk-discount`), indikator harga coret + badge diskon (`BookPriceCell`), pengurutan kolom, serta aksi sejajar `Ubah` (`outline`) dan `Arsipkan`/`Publikasikan` (`outline`). |
| `/admin/products/drafts` | `books`, `categories` | Daftar produk berstatus `draft` yang sudah ada di database, dengan pencarian debounce, filter kategori, dan aksi `Ubah` (`outline`) serta `Publikasikan` (`default` hitam, `PATCH /admin/books/:id/status`). |
| `/admin/products/new` | `categories`, `submissions` | Buat Produk (`ProductForm` `mode="create"`): mendukung prefill otomatis metadata & `Dokumen Preview` dari `?submission=<kode>`, wajib mengunggah `Gambar Produk` (min. 1 ke `POST /admin/uploads/product-images`) dan `Dokumen Preview` PDF (`POST /admin/uploads/product-preview`), input `Stok`, dan **langsung mempublikasikan produk (`status: "published"`)** melalui `POST /admin/books` lalu kembali ke `/admin/products`. |
| `/admin/products/[slug]/edit` | `books`, `categories`, `submissions` | Ubah Produk (`ProductForm` `mode="edit"` berdasarkan `slug`): memperbarui metadata, `Stok`, `Diskon Produk` (`originalPrice` & `discountLabel` tersinkron dengan `books.harga` dan `book_discounts`), gambar, dan `Dokumen Preview` melalui `PATCH /admin/books/:id` (tanpa teks bantuan usulan harga pengajuan). |
| `/admin/categories` | `categories` | Kelola Kategori (15 baris/halaman, tanpa label penghitung `"n kategori"`): pencarian debounce `1,5 detik`, dialog tambah/ubah kategori, multi-select checkbox + `<AdminSelectionBar>` (`Hapus Terpilih` via `POST /admin/categories/bulk-delete`), dan aksi sejajar `Ubah` & `Hapus` (`POST/PATCH/DELETE /admin/categories*`). |
| `/admin/orders` | `orders` | Daftar Pesanan (15 baris/halaman, tanpa badge `"Mode pemantauan"`, tanpa kolom `Status`, dan tanpa filter status): pencarian debounce `1,5 detik`, dialog `Filter` rentang tanggal, dan tombol `Detail` (`outline`). |
| `/admin/orders/[orderNumber]` | `orders` | Detail Pesanan berdasarkan `orderNumber`: menampilkan item buku, rekonsiliasi biaya lengkap (subtotal + ongkir + biaya layanan − diskon = total pembayaran), serta akordeon informasi pembeli, pembayaran, dan kronologi pengiriman. |
| `/admin/reports` | `books`, `categories`, `orders` | Laporan & Analitik (`useAdminReport` + `report-utils`): popover `Pilih Periode` terbagi menjadi `By Template` (`7 Hari Terakhir`, `30 Hari Terakhir`, `Tahun Ini`) dan `Custom` (input `Dari Tanggal` & `Sampai Tanggal` inline) dengan `Reset` merah ghost (tanpa tombol `"Kembalikan ke 30 hari terakhir"`). Tabel `Performa Produk` dan `Performa Kategori` menampilkan `Kontribusi` dalam persentase saja (tanpa progress bar dan tanpa paragraf teks rekonsiliasi) serta dropdown `Urutkan:`. |
| `/admin/settings` | `user` (profil sesi) | Pengaturan Akun Admin dengan tab menu **`Ubah Password`** (`PATCH /profile/password`) dan **`Ubah Email`** (`PATCH /profile/email` dengan verifikasi password saat ini). |

## Pemeriksaan saat memodifikasi halaman

- Saat menambah atau mengubah route admin, periksa `getPageRequirements(path)` di `stores/admin-store.ts` dan breadcrumb di `app/admin/layout.tsx`.
- Pastikan komponen tabel menggunakan `DEFAULT_ADMIN_PAGE_SIZE` (`15`) dan `AdminPagination` dengan `itemLabel` yang sesuai agar teks `"Menampilkan n dari m <item>"` tetap konsisten.
- Jalankan `npx tsc --noEmit`, `npm run lint`, dan `npm run build` sebelum menyelesaikan tugas.
