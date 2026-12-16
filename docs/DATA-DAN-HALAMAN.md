# Peta Data dan Halaman Frontend

Dokumen ini menggambarkan implementasi yang ada, termasuk bagian yang masih memakai data lokal. Mulai dari [README](../README.md), lalu gunakan dokumen ini saat mengubah halaman atau integrasi. Nama endpoint di bawah memakai prefix `/api` pada base URL.

## Aliran umum

```text
Halaman / komponen
  → Zustand store atau apiRequest
  → Bearer token + HTTP → BE → database
  ← data / error ← serializer BE
  → state store → tampilan
```

`apiRequest` mengubah respons HTTP menjadi `ok`, `data`, `message`, `status`, dan `meta`. Admin mengirim token sesi secara eksplisit. Guard FE mengatur navigasi, sedangkan BE memverifikasi token dan role untuk setiap akses yang dilindungi.

## Penyimpanan dan sumber data

| State | Sumber dan masa hidup | Catatan |
| --- | --- | --- |
| Auth toko | `auth-store`, persist `lppm-auth`; token `lppm-auth-token` di localStorage | Login/register memanggil BE. Profil dan alamat diubah lewat API dan dicerminkan ke store. |
| Admin | `admin-store` dalam memori; token `lppm-admin-session` di sessionStorage | Resource diambil sesuai route, cache 30 detik. Navigasi dapat menampilkan cache sambil mengambil ulang data. |
| Katalog toko | `catalog-store`, localStorage, awal `BOOK_LIST` / `CATEGORY_LIST` | `/dashboard` memanggil GET buku dan kategori. Halaman etalase membaca store; ketika belum berhasil dimuat dapat menampilkan data awal atau data tersimpan. |
| Keranjang | `cart-store`, `lppm-cart` di localStorage | Operasi tambah, ubah dan hapus di FE bersifat lokal. BE memiliki API keranjang tersendiri, tetapi store ini tidak memanggilnya. |
| Pesanan toko | `order-store`, `lppm-order-v2` di localStorage | Dimulai dengan `INITIAL_MOCK_ORDERS`. Pembuatan dan pembayaran memanggil API; fungsi `fetchOrders` tersedia, tetapi tidak dipanggil halaman pelacakan saat ini. |
| Profil | `profile-store` dan `auth-store` | Perubahan profil dan password dikirim sebagai dua request berurutan. Profil bisa sudah berubah jika perubahan password berikutnya gagal. |
| Pengajuan lama | `submission-store` persist dan data contoh | Admin baru memakai `admin-store`, form publik memanggil API secara langsung. Jangan menyamakan dua store tersebut. |

## Sumber data per halaman

| Halaman | Data yang digunakan dan tindakan |
| --- | --- |
| `/` | `auth-store.currentUserId` menentukan redirect ke dashboard atau login. |
| `/login`, `/daftar` | `auth-store` memanggil `/auth/login` atau `/auth/register`; menyimpan user dan token. |
| `/forgot-password`, `/verifikasi-otp`, `/reset-password` | `auth-store` memanggil endpoint reset berurutan; state OTP FE menyimpan konteks alur. OTP BE disertakan dalam respons hanya di non-production. |
| `/dashboard` | Membaca buku dari catalog-store dan memanggil fetch buku/kategori saat mount; gambar UI dapat berasal dari `mock-content`. |
| `/etalase` | Membaca dan memfilter buku berstatus published di catalog-store; pencarian dan sorting dilakukan di browser, juga memakai `lib/discounts.ts`. |
| `/etalase/[id]` | Mencari buku di catalog-store dan menambah ke cart-store; galeri memakai helper `mock-content`. |
| `/keranjang` | Item dan subtotal dari cart-store, data buku dari catalog-store. |
| `/checkout` | Auth-store untuk pengguna/alamat, cart-store dan catalog-store untuk item, order-store untuk menyimpan alamat checkout. |
| `/pembayaran` | Cart dan alamat checkout lokal → `POST /orders` dengan item dan metode → respons disimpan di order-store → keranjang lokal dibersihkan jika berhasil. |
| `/pembayaran/va` | Pesanan dari order-store berdasarkan query `orderId`; `markOrderPaid` memanggil `POST /orders/:id/pay`. Saat ini navigasi ke halaman berhasil terjadi tanpa menunggu hasil request. |
| `/pembayaran/berhasil` | Mencari orderId di order-store, bukan mengambil detail langsung dari API. |
| `/lacak-pesanan` | Membaca order-store dan catalog-store; tidak memanggil `fetchOrders` saat halaman dibuka. |
| `/profil` | Pengguna dari auth-store; profile-store mendelegasikan perubahan profil dan alamat ke auth-store/API. |
| `/pengajuan` | Mengambil kategori dari `GET /categories`; mengirim formulir dan file base64 ke `POST /public/submissions`. |
| `/admin/login` | `loginAdmin` pada admin-store → `POST /auth/admin/login` → token sessionStorage. |
| `/admin`, `/admin/laporan` | Guard memuat buku, kategori dan pesanan admin. `useAdminReport` dan `report-utils` mengubahnya menjadi metrik dan tabel di browser. |
| `/admin/pengajuan` | Pengajuan dari admin-store; stream SSE memicu pemuatan ulang paksa. |
| `/admin/pengajuan/[id]` | Pengajuan dan buku dari admin-store; perubahan status melalui API admin. |
| `/admin/produk`, `/admin/produk/draft` | Buku dan kategori admin-store; perubahan buku/status melalui API admin. |
| `/admin/produk/buat` | Kategori dan pengajuan dari admin-store; membuat buku melalui `POST /admin/books`. |
| `/admin/produk/ubah/[id]` | Buku, kategori dan pengajuan dari admin-store; menyimpan lewat `PUT /admin/books/:id`. |
| `/admin/kategori` | Kategori admin-store; tambah, ubah, hapus lewat API admin. |
| `/admin/pesanan`, `/admin/pesanan/[id]` | Daftar dari admin-store; detail mengambil item dari daftar yang sudah dimuat dan menggunakan adaptasi laporan. |
| `/admin/pengaturan` | Ubah password melalui admin-store dan `PATCH /admin/password`. |

## Alur data utama dan batasannya

**Pengajuan → produk.** Form publik mengambil kategori, mengirim data dan lampiran. BE menyimpan pengajuan dan memancarkan event; halaman admin berlangganan event dan meminta ulang daftar. Admin membuka detail, lalu form produk menggunakan data pengajuan. Pembuatan produk dapat menyertakan `submissionId`; BE mencatat hubungan dan memproses pengajuan.

**Katalog → pesanan.** Dashboard mengambil katalog ke store. Etalase membaca data itu, kemudian keranjang disimpan lokal. Checkout menyimpan pilihan alamat; halaman pembayaran mengirim daftar ID dan jumlah ke BE. Harga final dihitung oleh BE dari data buku, sehingga subtotal lokal dan server dapat berbeda jika harga berubah.

**Pembayaran dan laporan.** Konfirmasi VA memanggil API simulasi pembayaran. BE memvalidasi status dan stok lalu memperbarui pesanan. Halaman VA saat ini tidak menunggu hasil sebelum redirect; tampilan sukses tidak cukup untuk membuktikan pembayaran berhasil. Dashboard dan laporan admin menghitung metrik dari data admin yang dimuat, bukan menggunakan data statis `report-data.ts`.

**Cache dan kegagalan.** `loadAdminPage` memuat resource yang dibutuhkan secara paralel dan membuang respons bila sesi berubah. Pada 401/403, `adminRequest` menghapus sesi. Sebelum menambah halaman, perbarui `getPageRequirements` dan pertimbangkan invalidasi resource setelah mutasi.

## Pemeriksaan perubahan

- Cocokkan payload dengan validator BE dan respons dengan `lib/types.ts`; uji kegagalan API, refresh halaman, sesi kedaluwarsa, dan data kosong.
- Periksa akses langsung ke halaman yang membaca store lokal tanpa fetch. State yang tersimpan dapat berasal dari sesi sebelumnya atau data awal.
- Jalankan `npx tsc --noEmit`, `npm run lint`, dan `npm run build`. Uji integrasi membutuhkan BE dan database uji yang sesuai.
