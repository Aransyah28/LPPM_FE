# Peta Data dan Halaman Frontend

Dokumen ini memetakan seluruh route halaman App Router di `LPPM-FE`, sumber state/API yang dipakai, desain tema, serta riwayat perubahan frontend. Mulai dari [README](../README.md) dan [AGENTS](../AGENTS.md). Seluruh nama endpoint backend di bawah berada di bawah prefix **`/api/v1`**.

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
| Katalog toko (`catalog-store`) | `localStorage` (`lppm-catalog-storage`) | Menyimpan data buku dari API untuk keranjang, checkout, dan riwayat pembeli. Beranda, katalog, dan detail memakai respons API saat halaman dibuka. |
| Keranjang (`cart-store`) | DB `/api/v1/cart*` + cache `localStorage` (`lppm-cart`) | Item keranjang dan harga terkini katalog disinkronkan penuh ke backend DB (`GET/POST/PATCH/DELETE /cart*`), termasuk pengurangan/penghapusan item pasca-checkout parsial (`consumeOrderedItems`) dan pembersihan state saat logout. Hanya pilihan centang checkbox (`selectedBookIds`) yang masih disimpan di `localStorage`. |
| Pesanan toko (`order-store`) | Alamat sementara checkout di `localStorage` (`lppm-order-v2`) + API `/orders*` | Checkout membuat pesanan via `POST /orders` dan konfirmasi VA memanggil `POST /orders/:id/pay`. Alamat tersimpan user dibaca dari `/addresses`; alamat manual dikirim saat `POST /orders`. Riwayat dan detail pesanan dibaca langsung dari API tanpa cache browser. |
| Profil (`profile-store`) | Memori + delegasi ke `auth-store` | Perubahan profil (`PATCH /profile`) dan password (`PATCH /profile/password`) dikirim berurutan. |
| Pengajuan lama (`submission-store`) | `localStorage` (legacy prototipe pembeli) | Tidak digunakan oleh panel admin maupun formulir internal `/submissions`. Formulir memanggil API dengan token admin. |

## Sumber data dan perilaku per halaman

### 1. Halaman Publik & Pembeli (`app/`, `app/(auth)/`, `app/(shop)/`)

| Route Halaman | Sumber data, endpoint, dan perilaku utama |
| --- | --- |
| `/` | Mengarahkan seluruh pengunjung (tamu maupun pengguna login) langsung ke `/dashboard` sebagai endpoint awal publik. |
| `/login`, `/register` | Memanggil `POST /auth/login` atau `POST /auth/register`, menyimpan profil user dan `lppm-auth-token`, dan menampilkan skeleton saat `GuestGuard` memeriksa sesi. Kedua halaman memakai panel tengah serta header dan footer toko. Formulir daftar berisi nama, alamat, email, dan kata sandi. Alamat tampil di profil dan dapat dilengkapi di checkout. |
| `/forgot-password`, `/verify-otp`, `/reset-password` | Memakai panel, header, dan footer yang sama dengan login. Alur meminta kode, memverifikasi kode, menyimpan kata sandi baru, lalu menampilkan konfirmasi. Status konfirmasi email ditampilkan jika respons pengiriman menyertakan `emailSent: true`. Backend lokal saat ini mengembalikan kode simulasi. Konteks pemulihan hanya tersimpan di memori tab. |
| `/dashboard` | Terbuka untuk publik tanpa login. Banner dengan tiga gambar lokal berputar setiap 4 detik serta mendukung panah, indikator, dan geser. Koleksi Buku menampilkan tab Terlaris, Promo, dan Terbaru melalui `GET /book-collections`, dengan Terbaru sebagai tab awal. Koleksi gagal dimuat menyediakan tombol coba lagi. Pesan kosong dibedakan untuk seluruh koleksi dan tiap tab. Banner promo tampil saat ada promo aktif dan membuka tab Promo. Footer memuat kontak resmi LPPM UPNVJ. |
| `/catalog` | Terbuka untuk publik tanpa login. Membaca semua halaman `GET /books` untuk pencarian judul, penulis, atau ISBN, filter kategori, hitungan kategori, serta pengurutan. Pencarian diterapkan setelah 1,5 detik tanpa ketikan, atau langsung dengan Enter. Tombol X dan reset membatalkan pencarian yang masih menunggu. Kategori tampil di sisi kiri pada desktop dan sebagai pilihan di atas hasil pada ponsel. Toolbar menampilkan pencarian, urutan, dan jumlah hasil. `ProductCard` memakai gaya yang sama dengan beranda dan membaca sampul, penulis, harga, serta diskon dari objek `Book`. Katalog membedakan data kosong, pencarian tanpa hasil, dan kegagalan memuat. Akses PDF tersedia di detail buku. |
| `/catalog/[slug]` | Terbuka untuk publik tanpa login. Memanggil `GET /books/:id` berdasarkan slug atau UUID saat detail dibuka dan saat tab browser kembali aktif. Galeri dan pembelian tampil berdampingan di layar lebar dan bertumpuk pada ponsel. Galeri memakai urutan gambar dari API dengan sampul di depan, menampilkan empat thumbnail sekaligus jika tersedia, dan ikut menggulir saat pengunjung memilih gambar lewat panah. Gambar utama mengisi bingkai dan gambar utuh bisa dilihat lewat zoom. Sinopsis serta metadata muncul di tab sesuai data yang tersedia. Tombol preview membuka PDF di tab baru dan browser memilih penampil atau unduhan sesuai konfigurasinya. Tautan buku tetap berlaku setelah judul diedit. Rekomendasi memakai `ProductCard` dan daftar buku publik, dengan opsi coba lagi jika gagal serta tautan ke katalog lengkap. Aksi tambah ke keranjang mengarahkan tamu ke `/login`. |
| `/cart` | Judul dan footer berada di layout, di luar penantian validasi sesi. Hanya buku yang dicentang yang dihitung. Memilih semua berlaku untuk seluruh daftar yang tersedia, termasuk baris yang belum tampil. Keranjang menampilkan 10 baris pertama dan menambah baris dalam kelompok hingga 10 saat digulir. Jumlah maksimal 99 unit per buku. |
| `/checkout` | Menampilkan J&T Express Indonesia sebagai kurir sementara. Mengirim alamat, item terpilih, dan metode tetap `BNI_VA` ke `POST /orders`. Setelah pesanan dibuat, keranjang mengurangi jumlah yang masuk pesanan. |
| `/payment` | Mengirim alamat checkout, metode tetap `BNI_VA`, dan item keranjang yang dipilih ke `POST /orders`. Setelah berhasil, hanya jumlah yang masuk pesanan yang dikeluarkan dari keranjang. |
| `/payment/virtual-account` | Membaca instruksi VA lewat `GET /orders/:id`. Konfirmasi bayar memanggil `POST /orders/:id/pay` dan mengarahkan ke `/payment/success` setelah backend menerima pembayaran. |
| `/payment/success` | Membaca detail pesanan berdasarkan `?orderId=...` lewat `GET /orders/:id` dan menampilkan ringkasan pembayaran berhasil. |
| `/orders` | Membaca semua halaman `GET /orders` untuk akun aktif. Pencarian memakai nomor pesanan atau judul buku yang tercatat pada transaksi. Rincian menampilkan alamat, pembayaran, resi, dan riwayat pengiriman dari API. Judul halaman tetap tampil saat daftar dimuat. |
| `/profile` | Menggunakan header, footer, dan palet toko. Tab Identitas Diri dan Keamanan memuat formulir profil, alamat, dan kata sandi pembeli yang terhubung ke `profile-store` / `auth-store`. |

### 2. Halaman Admin (`app/admin/*` dan `app/submissions`)

Seluruh route di bawah (kecuali `/admin/login`) dilindungi oleh `AdminGuard` di `app/admin/layout.tsx`. Topbar menampilkan breadcrumb di kiri dan **hanya** tombol tema (`Sun`/`Moon`) di kanan; sidebar menampilkan satu tombol collapse di header sidebar, grup collapsible (`Katalog & Publikasi`, `Transaksi & Analitik`), serta footer berisi profil akun, `Pengaturan`, dan tombol `Keluar` merah.

| Route Halaman | Resource `admin-store` | Endpoint & perilaku utama |
| --- | --- | --- |
| `/admin/login` | — | `loginAdmin` → `POST /auth/admin/login` → simpan token ke `sessionStorage` → redirect default ke `/admin`. Menggunakan palet netral yang seragam dengan beranda admin, tanpa tombol kembali ke etalase. |
| `/admin` | `books`, `categories`, `orders` | Beranda Dashboard: kartu KPI tanpa pembulatan (`Rp127.500`), `Performa Penjualan` (`7 hari` / `30 hari` / `90 hari`, grafik monokrom), `Ringkasan Pesanan`, `Performa Produk` (1 kartu full-width bertab `Terlaris` / `Terbaru Dipublikasikan`), dan `Akses Cepat`. |
| `/submissions` | Sesi admin | Formulir internal dengan `AdminGuard`. Mengambil kategori aktif dari `GET /categories`, lalu mengirim metadata karya, dokumen preview PDF, dan gambar produk ke `POST /submissions/public` memakai token admin. |
| `/admin/submissions` | `submissions` | Daftar Pengajuan Publish (15 baris/halaman, tanpa kolom `Status`). Dilengkapi `DebouncedSearchInput` (`1,5 detik`), dialog `Filter` rentang tanggal (tanpa filter status) dengan tombol `Reset` merah ghost, sinkronisasi SSE `/admin/submissions/stream`, serta aksi baris sejajar `Lihat Detail` (`outline`) dan `Buat Produk` (`default` hitam). |
| `/admin/submissions/[code]` | `submissions` | Detail Pengajuan berdasarkan `kode` (mis. `DUMMY-SUB-001`). Menampilkan `Informasi Karya` dalam 3 sub-kelompok rapi, `Dokumen Preview` (*hug content*, modal `Preview` PDF + `Unduh`), `Gambar Produk` (tombol `Unduh` saja), dan aksi `Buat Produk` tanpa kontrol ubah status atau pengunci produk duplikat. |
| `/admin/products` | `books`, `categories` | Kelola Produk (`Published` & `Archived`, 15 baris/halaman): tab `Semua Katalog` / `Published` / `Archived` / `Diskon`, pencarian debounce `1,5 detik`, `ProductFilterDialog`, multi-select checkbox untuk `Tetapkan Diskon` / `Hapus Diskon` massal (`PATCH /admin/books/bulk-discount`), indikator harga coret + badge diskon (`BookPriceCell`), pengurutan kolom, serta aksi sejajar `Ubah` (`outline`) dan `Arsipkan`/`Publikasikan` (`outline`). |
| `/admin/products/drafts` | `books`, `categories` | Daftar produk berstatus `draft` yang sudah ada di database, dengan pencarian debounce, filter kategori, dan aksi `Ubah` (`outline`) serta `Publikasikan` (`default` hitam, `PATCH /admin/books/:id/status`). |
| `/admin/products/new` | `categories`, `submissions` | Buat Produk mendukung pengisian metadata dan preview dari `?submission=<kode>`. Form mewajibkan gambar dan PDF preview, lalu **langsung mempublikasikan produk** melalui `POST /admin/books`. |
| `/admin/products/[slug]/edit` | `books`, `categories`, `submissions` | Ubah Produk memperbarui metadata, diskon, gambar, dan PDF preview melalui `PATCH /admin/books/:id`. |
| `/admin/categories` | `categories` | Kelola Kategori (15 baris/halaman, tanpa label penghitung `"n kategori"`): pencarian debounce `1,5 detik`, dialog tambah/ubah kategori, multi-select checkbox + `<AdminSelectionBar>` (`Hapus Terpilih` via `POST /admin/categories/bulk-delete`), dan aksi sejajar `Ubah` & `Hapus` (`POST/PATCH/DELETE /admin/categories*`). |
| `/admin/orders` | `orders` | Daftar Pesanan (15 baris/halaman, tanpa badge `"Mode pemantauan"`, tanpa kolom `Status`, dan tanpa filter status): pencarian debounce `1,5 detik`, dialog `Filter` rentang tanggal, dan tombol `Detail` (`outline`). |
| `/admin/orders/[orderNumber]` | `orders` | Detail Pesanan berdasarkan `orderNumber`: menampilkan item buku, rekonsiliasi biaya lengkap (subtotal + ongkir + biaya layanan − diskon = total pembayaran), serta akordeon informasi pembeli, pembayaran, dan kronologi pengiriman. Tampilan bersifat *read-only* (status diperbarui otomatis oleh sistem), header *Nomor Pesanan* sejajar atas tanpa UUID internal `order.id`. |
| `/admin/reports` | `books`, `categories`, `orders` | Laporan & Analitik (`useAdminReport` + `report-utils`): popover `Pilih Periode` terbagi menjadi `By Template` (`7 Hari Terakhir`, `30 Hari Terakhir`, `Tahun Ini`) dan `Custom` (input `Dari Tanggal` & `Sampai Tanggal` inline) dengan `Reset` merah ghost (tanpa tombol `"Kembalikan ke 30 hari terakhir"`). Tabel `Performa Produk` dan `Performa Kategori` menampilkan `Kontribusi` dalam persentase saja (tanpa progress bar dan tanpa paragraf teks rekonsiliasi) serta dropdown `Urutkan:`. |
| `/admin/settings` | `user` (profil sesi) | Pengaturan Akun Admin dengan tab menu **`Ubah Password`** (`PATCH /profile/password`) dan **`Ubah Email`** (`PATCH /profile/email` dengan verifikasi password saat ini). |

## Pemeriksaan saat memodifikasi halaman

- Saat menambah atau mengubah route admin, periksa `getPageRequirements(path)` di `stores/admin-store.ts` dan breadcrumb di `app/admin/layout.tsx`.
- Pastikan komponen tabel menggunakan `DEFAULT_ADMIN_PAGE_SIZE` (`15`) dan `AdminPagination` dengan `itemLabel` yang sesuai agar teks `"Menampilkan n dari m <item>"` tetap konsisten.
- Jalankan `npx tsc --noEmit`, `npm run lint`, dan `npm run build` sebelum menyelesaikan tugas.

## Sistem Tema & Riwayat Perubahan Frontend

- **Dual Theme (`app/globals.css`, `store-theme.module.css`):** Token `:root` default serta `<Skeleton>` (`bg-muted`) diselaraskan ke palet hangat Store (`#fffefb`, `#f4f2eb`, `#eef3ee`, `#232b25`, `#263c32`, `#9b4833`) dan `ShopLayout` dibungkus `theme.storeTheme` sejak SSR sehingga *hard refresh* di rute publik bebas kilasan biru/cyan; `html.admin-theme` mengoverride variabel saat berada di `/admin/*` atau `/submissions`.
- **2026-12-18:**
  - Menyelaraskan toast publik di `AppProviders` dengan token Store melalui `store-toast.module.css`, dengan ikon sesuai jenis pesan dan label tombol tutup dalam bahasa Indonesia. Toast pada rute admin memakai konfigurasi tema admin.
  - Menyambungkan `cart-store` ke endpoint `/api/v1/cart*`, sinkronisasi harga katalog terbaru, dan pembersihan state saat logout/sesi kedaluwarsa.
  - Menyelaraskan token `:root`, `store-theme.module.css`, `ShopLayout`, dan `<Skeleton>` agar *hard refresh* pada rute publik bebas kilasan warna biru-cyan.
  - Menghapus tampilan UUID internal (`order.id`) serta menyelaraskan perataan atas kolom *Status Pesanan* di `/admin/orders/[orderNumber]`.
- **2026-12-17:** Menambahkan dialog pencarian semantik (`product-search-dialog.tsx` → `GET /books/search` + highlight kata kunci), menyelaraskan cart & checkout/thank-you bergaya Nokshi/Shopify, membatasi pagination etalase maks 15 buku, lightbox zoom detail produk, dan menyempurnakan beranda publik `/dashboard`.
- **2026-12-16:** Redesign admin panel bergaya `shadcn-admin` (`html.admin-theme` skala `90%`, `Inter`), pembersihan topbar/sidebar, 15 baris paginasi seragam, fitur diskon massal & bulk delete kategori, `Dokumen Preview` PDF & `Gambar Produk`, serta halaman `Ubah Password` / `Ubah Email`.
