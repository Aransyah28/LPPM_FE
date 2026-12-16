# LPPM Store — Blueprint Frontend

Dokumen ini menjelaskan struktur, konvensi desain, dan alur data frontend LPPM Store (UPNVJ Press) untuk developer dan agent AI. Gunakan bersama [aturan agent](AGENTS.md) dan [SSoT workspace](../SSoT.md). Kontrak API dan database dijelaskan di [blueprint backend](../LPPM-BE/README.md) bila kedua repo berada dalam workspace yang sama. Perbarui dokumen ini setiap kali route, komponen bersama, atau alur data berubah.

Untuk rincian sumber data dan perilaku setiap halaman, baca [Peta Data dan Halaman](docs/DATA-DAN-HALAMAN.md).

## Gambaran sistem

Frontend dibangun dengan Next.js `16.2.4` App Router, React `19.2.4`, TypeScript, Tailwind CSS v4, komponen berbasis shadcn/ui, `next-themes`, `use-debounce`, dan Zustand `5`. Browser berkomunikasi dengan Express API pada prefix **`/api/v1`**. Backend menangani autentikasi JWT, aturan bisnis, PostgreSQL (Supabase), dan unggahan berkas ke Supabase Storage (`pengajuan-media` & `produk-media`).

```text
Browser → Next.js App Router → lib/api.ts → Express /api/v1 → PostgreSQL (Supabase)
                           ↘ Zustand stores                 ↘ Supabase Storage & SSE
```

## Menjalankan lokal

1. Siapkan Node.js `20.9+` sesuai persyaratan Next.js 16, lalu jalankan `npm ci`.
2. Pastikan backend aktif (lihat README `LPPM-BE`). Buat `.env.local` di root FE dengan `NEXT_PUBLIC_API_URL=http://localhost:8001/api/v1`. Tanpa variabel tersebut, `lib/api.ts` menggunakan fallback `http://localhost:8000/api/v1`.
3. Jalankan `npm run dev` dan akses `http://localhost:3000`. Panel admin masuk dari `/admin/login` (default pasca-login menuju `/admin`), sedangkan formulir pengajuan publik berada di `/submissions`.
4. Verifikasi perubahan dengan `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.

Alamat `NEXT_PUBLIC_API_URL` dibaca langsung di browser sehingga origin FE harus diizinkan pada `CORS_ORIGINS` backend. Jangan menaruh kunci rahasia di variabel `NEXT_PUBLIC_*`.

## Peta folder

| Lokasi | Tanggung jawab |
| --- | --- |
| `app/(auth)` | `/login`, `/register`, `/forgot-password`, `/verify-otp`, `/reset-password` untuk pembeli |
| `app/(shop)` | `/dashboard`, `/catalog`, `/catalog/[slug]`, `/cart`, `/checkout`, `/payment/*`, `/orders`, `/profile` |
| `app/admin` | `/admin/login`, `/admin` (Beranda), `/admin/submissions`, `/admin/products/*`, `/admin/categories`, `/admin/orders/*`, `/admin/reports`, `/admin/settings` |
| `app/submissions` | Formulir pengajuan naskah publik (`/submissions`) dengan gaya visual `html.admin-theme` |
| `components/ui` | Komponen UI dasar bergaya shadcn/ui (`button`, `dialog`, `popover`, `calendar`, `select`, `table`, dll.) |
| `components/admin` | Komponen reusable admin (`AdminSidebar`, `AdminPageHeader`, `AdminDataTable`, `AdminPagination`, `DebouncedSearchInput`, `KpiStatCard`, `ProductForm`, `ProductFilterDialog`, `analytics-charts`, dll.) |
| `components/shop`, `components/shared` | Komponen etalase toko dan komponen lintas domain seperti `BackNavLink` |
| `components/guards` | Guard sesi/role (`AdminGuard`, `AdminGuestGuard`, guard pembeli) |
| `stores` | State Zustand per domain (`admin-store`, `auth-store`, `catalog-store`, `cart-store`, `order-store`, `profile-store`, `submission-store`) |
| `lib` | Client HTTP (`api.ts`), tipe domain (`types.ts`), pemformatan (`format.ts`), kalkulasi laporan (`report-utils.ts`), utilitas berkas (`file.ts`) |
| `hooks` | Hook React bersama termasuk `use-admin-report.ts` |
| `docs/superpowers` | Arsip spesifikasi/rencana historis (jangan dijadikan acuan implementasi terkini tanpa mengecek `SSoT.md` dan kode) |

## Autentikasi, state, dan tema

- `lib/api.ts` menyisipkan header `Authorization: Bearer <token>` dan menormalisasi hasil HTTP ke `{ ok, data, message, status, meta }`.
- **Pembeli (`(shop)`):** menyimpan token di `localStorage` (`lppm-auth-token`) dan profil di `stores/auth-store.ts`.
- **Admin (`/admin/*`):** menyimpan token di `sessionStorage` (`lppm-admin-session`) melalui `stores/admin-store.ts`. `loadAdminPage` memuat resource yang dibutuhkan per route secara paralel dengan cache in-memory 30 detik (`hasCachedAdminData`) agar perpindahan halaman instan tanpa tertutup skeleton berulang.
- **Tema Admin & Pengajuan Publik (`html.admin-theme`):** `components/app-providers.tsx` mengelola kelas `html.admin-theme` secara terpusat berdasarkan `usePathname()` untuk `/admin/*` dan `/submissions` (`app/globals.css`: `font-size: 90%`, font `Inter`, palet netral slate bergaya `shadcn-admin`, dark mode `next-themes`, kontrol kompak, tabel `font-normal` tanpa menu aksi tersembunyi `...`, paginasi 15 baris tanpa pemilih baris per halaman, dan format mata uang persis `Rp127.500`).

## Alur utama admin

1. **Login & Shell:** Admin masuk di `/admin/login` (`POST /api/v1/auth/admin/login`) dan diarahkan ke Beranda `/admin`. Topbar hanya memuat breadcrumb di kiri dan tombol pengubah tema (`Sun`/`Moon`) di kanan; sidebar memuat satu-satunya tombol collapse, grup menu collapsible (`Katalog & Publikasi`, `Transaksi & Analitik`), kartu akun, `Pengaturan`, serta tombol `Keluar` merah.
2. **Pengajuan Publik → Publikasi Produk:** Penulis mengirim naskah, metadata, **Dokumen Preview** (`isPreview: true`, **khusus `PDF`**), dan **Gambar Produk** (`JPG/PNG/WEBP`) melalui `/submissions` (`POST /api/v1/submissions/public`, kategori ditarik dari `GET /api/v1/categories`). Panel `/admin/submissions` menerima sinyal real-time lewat SSE `/api/v1/admin/submissions/stream`. Dari daftar maupun `/admin/submissions/[code]`, admin dapat meninjau `Dokumen Preview` secara inline, mengunduh gambar produk, dan langsung menekan `Buat Produk` (`/admin/products/new?submission=<kode>`).
3. **Katalog & Dokumen Preview Produk:** `Buat Produk` mengisi otomatis metadata serta `Dokumen Preview` dari pengajuan (atau menerima unggahan baru ke `POST /api/v1/admin/uploads/product-preview` & `POST /api/v1/admin/uploads/product-images`) dan **langsung mempublikasikan produk (`status: "published"`)** ke `/admin/products`. Produk berstatus `draft` yang sudah ada tetap dapat dikelola dan dipublikasikan melalui `/admin/products/drafts`.
4. **Pesanan & Laporan:** `/admin/orders` menampilkan daftar pesanan dengan pencarian debounce `1,5 detik` dan dialog `Filter` rentang tanggal; `/admin/orders/[orderNumber]` menampilkan rekonsiliasi biaya lengkap (subtotal + ongkir + biaya layanan − diskon = total). `/admin` dan `/admin/reports` mengolah metrik penjualan, kontribusi persentase produk/kategori, dan filter periode (`By Template`: `7 Hari Terakhir`, `30 Hari Terakhir`, `Tahun Ini`; serta `Custom` tanggal) secara sinkron melalui `hooks/use-admin-report.ts` dan `lib/report-utils.ts`.

## Kontrak pengembangan

- Pastikan payload dan tipe di `lib/types.ts` cocok dengan schema Zod di `LPPM-BE/src/validators/schemas.ts`.
- Tunggu respons API selesai sebelum menampilkan toast sukses, dan segarkan state/cache `admin-store` yang terkait.
- Gunakan komponen bersama (`AdminPageHeader`, `BackNavLink`, `DebouncedSearchInput`, `AdminDataTable`, `AdminPagination`, `SectionCard`, `KpiStatCard`) alih-alih menduplikasi markup di halaman baru.
- Jalankan `npx tsc --noEmit`, `npm run lint`, dan `npm run build` setiap selesai mengubah kode FE.
