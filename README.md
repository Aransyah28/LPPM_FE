# LPPM Store — Blueprint Frontend

Dokumen ini menjelaskan arsitektur, tech stack, fitur, konvensi desain, dan alur data frontend **LPPM Store (UPNVJ Press)** secara mandiri di dalam repo `LPPM-FE`. Baca juga [aturan agent](AGENTS.md) dan [Peta Data dan Halaman](docs/DATA-DAN-HALAMAN.md) sebelum memodifikasi kode.

## Tech Stack & Dependensi Utama

| Lapisan | Teknologi / Library | Peran |
| --- | --- | --- |
| **Framework & Runtime** | Next.js `16.2.4` (App Router, Turbopack), React `19.2.4`, TypeScript `5` | SSR/CSR routing, bundle optimization, static & dynamic pages |
| **Styling & UI System** | Tailwind CSS `v4`, shadcn/ui (`@base-ui/react 1.4.1`, `@radix-ui/react-slot 1.2.4`), `tw-animate-css`, `next-themes 0.4.6` | Token tema ganda (Toko hangat `#fffefb` & Admin `shadcn-admin` slate + dark mode) |
| **State & Form** | Zustand `5.0.12`, React Hook Form `7.73.1`, `@hookform/resolvers 5.2.2`, `zod 4.3.6` | Store per domain (`admin`, `auth`, `cart`, `catalog`, `order`) & validasi form |
| **Utilitas UX** | `use-debounce 10.1.1`, `lucide-react 1.11.0`, `sonner 2.0.7`, `date-fns 4.4.0`, `react-day-picker 10.0.3` | Debounced search `1,5s`, ikon, toast notifikasi, date picker kalender |

## Gambaran Sistem & Fitur Utama

Browser berkomunikasi dengan backend Express pada prefix **`/api/v1`** lewat `lib/api.ts`.

```text
Browser → Next.js App Router → lib/api.ts → Express /api/v1 → PostgreSQL (Supabase)
                           ↘ Zustand stores                 ↘ Supabase Storage & SSE
```

- **Store Publik (`/` → `/dashboard`, `/catalog`, `/cart`, `/checkout`, `/payment*`, `/orders`, `/profile`):**
  - Beranda publik tanpa login dengan banner sorotan otomatis, blok disiplin, dan tab koleksi (`Terlaris`, `Promo`, `Terbaru`) dari `GET /book-collections`.
  - Etalase (`/catalog`) pagination 15 buku/halaman, filter kategori, pengurutan, pencarian debounce `1,5s`, serta **Semantic Search Dialog** (`GET /books/search`) dengan highlight/bold kata kunci cocok pada judul & sinopsis.
  - Detail buku (`/catalog/[slug]`) dengan galeri + lightbox zoom dan preview dokumen PDF.
  - Toast situs publik memakai palet dan tipografi toko, ikon sesuai jenis pesan, serta tombol **Tutup notifikasi**.
  - Keranjang belanja (`/cart`) tersinkron langsung ke DB (`/api/v1/cart*`), pemilihan item via checkbox, checkout (`J&T Express Indonesia`, `BNI_VA`), halaman pembayaran VA, konfirmasi sukses, dan riwayat/pelacakan pesanan (`/orders`).
- **Panel Admin (`/admin/*`, `/submissions`):**
  - Dashboard KPI (tanpa pembulatan, grafik tren monokrom), Kelola Produk (`Published`, `Archived`, `Draft`, diskon satuan & bulk multi-select), Kelola Kategori (bulk delete), Pengajuan Publish (notifikasi SSE real-time), Daftar & Detail Pesanan (*read-only*, pembaruan otomatis sistem), Laporan & Analitik (`By Template` + `Custom`), serta Pengaturan Akun (`Ubah Password` & `Ubah Email`).

## Menjalankan Lokal

1. Siapkan Node.js `20.9+` dan jalankan `npm ci`.
2. Pastikan backend aktif, lalu buat `.env.local` dengan `NEXT_PUBLIC_API_URL=http://localhost:8001/api/v1` (fallback `http://localhost:8000/api/v1`). Jangan menaruh kunci rahasia di variabel `NEXT_PUBLIC_*`.
3. Jalankan `npm run dev` (atau `npm run build && npm run start`) pada `http://localhost:3000`.
4. Verifikasi sebelum selesai: `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.

## Peta Folder

| Lokasi | Tanggung jawab |
| --- | --- |
| `app/(auth)` | `/login`, `/register`, `/forgot-password`, `/verify-otp`, `/reset-password` |
| `app/(shop)` | `/dashboard`, `/catalog`, `/catalog/[slug]`, `/cart`, `/checkout`, `/payment/*`, `/orders`, `/profile` |
| `app/admin` | `/admin/login`, `/admin` (Beranda), `/admin/submissions/*`, `/admin/products/*`, `/admin/categories`, `/admin/orders/*`, `/admin/reports`, `/admin/settings` |
| `app/submissions` | Formulir pengajuan naskah (`/submissions`) bergaya admin |
| `components/ui` | Primitif shadcn/ui (`button`, `dialog`, `popover`, `calendar`, `table`, `skeleton`, dll.) |
| `components/admin` | Komponen admin reusable (`AdminSidebar`, `AdminPageHeader`, `AdminDataTable`, `AdminPagination`, `DebouncedSearchInput`, `KpiStatCard`, `ProductForm`, dll.) |
| `components/shop`, `components/shared` | Komponen toko (`store-theme.module.css`, `ProductCard`, `ProductSearchDialog`, `CheckoutShell`, `ShopHeader`, `ShopFooter`, `BookCover`, `BackNavLink`) |
| `components/guards` | Guard sesi/role (`AdminGuard`, `AdminGuestGuard`, `ShopRouteGuard`, `GuestGuard`) |
| `stores` | State Zustand (`admin-store`, `auth-store`, `cart-store`, `catalog-store`, `order-store`, `profile-store`, `submission-store`) |
| `lib` & `hooks` | Client HTTP (`api.ts`), format, kalkulasi laporan (`report-utils.ts`), utilitas file, `use-admin-report.ts`, `use-catalog-request.ts`, `use-debounced-search.ts` |
