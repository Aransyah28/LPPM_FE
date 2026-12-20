# LPPM-FE Agent Guidelines

Seluruh dokumentasi frontend bersifat mandiri di dalam repository ini. Sebelum memodifikasi kode, baca [README.md](./README.md) serta dokumentasi di `docs/`:
- [docs/01-arsitektur-dan-tema.md](./docs/01-arsitektur-dan-tema.md) — Tech stack, peta folder (`components/`, `lib/`, `stores/`), aliran API, dan Dual Theme.
- [docs/02-halaman-publik.md](./docs/02-halaman-publik.md) — Arsitektur fitur & menu role publik (`/` → `/dashboard`, `/catalog`, `/cart`, `/checkout`, `/payment/*`, `/orders`, `/profile`, `(auth)`).
- [docs/03-halaman-admin.md](./docs/03-halaman-admin.md) — Arsitektur fitur & menu admin (`/admin/*`) serta intake terbuka `/submissions`.
- [docs/04-panduan-maintenance.md](./docs/04-panduan-maintenance.md) — Setup lokal, checklist perubahan, verifikasi, dan changelog.
- [`RECOMMENDATIONS.md`](./RECOMMENDATIONS.md) — Panduan fitur semantic search & rekomendasi sesi (frontend + backend + sidecar).

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Aturan Wajib Frontend
1. **Base API & Route Bahasa Inggris (`lib/api.ts`):**
   - Mengarah ke `NEXT_PUBLIC_API_URL` (fallback `http://localhost:8000/api/v1`; lokal `.env.local` memakai `http://localhost:8001/api/v1`). Seluruh URL App Router berbahasa Inggris dengan identifier ramah baca (`slug`, `kode`, `orderNumber`).
2. **Auth & Sinkronisasi State (`stores/`):**
   - **Pembeli (`(shop)`, `(auth)`):** Token disimpan di `localStorage` (`lppm-auth-token`) dan divalidasi oleh `ensureValidSession()` (`auth-store.ts`). Keranjang belanja (`cart-store.ts`) disinkronkan penuh dengan endpoint DB `/api/v1/cart*` dan dikosongkan dari state lokal saat logout/sesi berakhir (hanya centang checkbox `selectedBookIds` & draft `checkoutAddress` yang disimpan di `localStorage`).
   - **Admin (`/admin/*`):** Token disimpan di `sessionStorage` (`lppm-admin-session`, pasca-login default ke `/admin`). `AdminGuard` memakai `hasCachedAdminData` + TTL `CACHE_TTL_MS = 30_000` agar navigasi menu tidak memblokir UI berulang. Route `/submissions` bersifat terbuka tanpa `AdminGuard` untuk komunikasi data dari admin publisher ke e-commerce.
3. **Dual Sistem Desain & Konsistensi Tema (`app/globals.css`, `components/app-providers.tsx`):**
   - **Area Toko Publik (`(shop)`, `(auth)`):** Token default `:root` dan `components/shop/layout/store-theme.module.css` memakai palet hangat Store (`#fffefb`, `#eef3ee`, `#f4f2eb`, `#deded3`, `#232b25`, `#263c32`, `#9b4833`) termasuk `<Skeleton>` (`bg-muted`), `ShopLayout`, dan `AuthLayout`, agar *hard refresh* tidak pernah berkedip warna cyan-biru.
   - **Area Admin (`/admin/*` & `/submissions`):** Kelas `html.admin-theme` dikelola terpusat oleh `AppProviders` (`font-size: 90%`, font `Inter`, palet netral slate + dark mode via `next-themes`, fokus responsif Desktop & Tablet).
4. **Konvensi Struktur Pemisahan Render vs Logic (`lib/`, `hooks/`, `components/`, `app/`):**
   - **Pure Logic (`lib/`):** Validasi skema Zod, konstanta, formatter, filter, sorter, mapper, unduh berkas (`downloadRemoteFile`), dan helper API berada di `lib/` (`auth.ts`, `submissions.ts`, `file.ts`, `shop/{address,catalog,checkout,cart,discounts,orders,profile,recommendations,search,session}.ts`, `admin/{categories,dashboard,orders,product-form,products,report-utils,reports-page,selection,settings,submissions}.ts`) tanpa React/JSX.
   - **Stateful Controller Hooks (`hooks/`):** Manajemen state, memoization, sinkronisasi store/API, efek, dan handler form dikemas di `hooks/` (`auth/use-auth-forms.ts`, `submissions/use-submission-intake.ts`, `shop/*`, `admin/*`). Khusus `useRef` elemen DOM dideklarasikan di komponen JSX dan diteruskan ke hook sebagai parameter (bukan dikembalikan oleh hook) agar mematuhi rule `react-hooks/refs`.
   - **Rekomendasi Sesi (`lib/shop/{session,recommendations}.ts`, `hooks/shop/use-session-{recommendations,feedback}.ts`):** ID sesi anonim di `localStorage` (`lppm.rec_session`, validasi `/^[A-Za-z0-9_-]{6,64}$/`). Sinyal dicatat *fire-and-forget* (`trackSearchSignal`, `trackBookSignal`) dan setiap sinyal yang berhasil memicu *change bus* (`notifySessionChanged`) sehingga `useSessionRecommendations` (beranda "Rekomendasi untukmu" & dialog pencarian) serta `useBookFeedback` (tombol Simpan/Tidak tertarik) memuat ulang otomatis. Jangan memanggil endpoint sidecar langsung dari frontend; selalu lewat `/api/v1` backend (`fetchHomeRecommendations`, `fetchSimilarBooks`, `recordSessionEvent`, dst.).
   - **Render Layer (`app/`, `components/`):** Komponen UI dikelompokkan dalam `components/shop/{layout,catalog,checkout}/` (termasuk `StorePageBanner`, `PaymentStatusScreen`, `.storeDialogShell`), `app/(auth)/auth-form-primitives.tsx`, `app/(shop)/profile/profile-section-primitives.tsx`, dan `components/admin/` (komponen pure UI bebas `admin-store` seperti `AdminSegmentedControl`, `AdminTableToolbar`, `AdminFormField`, `AffixInput`, `CollapsibleSectionCard`, `DateRangeFilterDialog`, `DocumentPreviewDialog`, `FileAssetRow` + `PdfPreviewDropzone`, `InlineStatusCallout`, `KeywordTagInput`, `SubmissionInfoSections`, serta `product-form/*`). Halaman `app/**` fokus pada JSX dan mengonsumsi view-model/handler dari hooks. Aset brand berada di `lib/brand-assets.ts` & `components/shared/campus-icon.tsx`.
5. **Konvensi UI Admin:**
   - **Topbar (`h-14`):** Kiri breadcrumb; kanan **hanya** tombol tema (`Sun`/`Moon`) — tanpa tombol collapse duplikat, ikon pengaturan, atau avatar profil.
   - **Sidebar:** Satu-satunya tombol collapse/expand di header sidebar; grup `Katalog & Publikasi` dan `Transaksi & Analitik` collapsible; footer berisi kartu akun, `Pengaturan`, dan tombol `Keluar` merah (`text-destructive`).
   - **Tipografi, Tabel & Paginasi:** `<h1>` & KPI `text-xl leading-7 font-bold`; tabel memakai `font-normal` & `text-foreground` seragam, tanpa zebra striping, seluruh tombol aksi baris ditampilkan sejajar langsung (tanpa dropdown `...`); paginasi tetap `15` baris tanpa pemilih jumlah baris (`"Menampilkan n dari m <item>"`); format mata uang persis tanpa pembulatan (`Rp127.500`); pencarian admin memakai `DebouncedSearchInput` (`1500 ms` tanpa ikon tunggu).
   - **Pesanan Admin:** Halaman detail pesanan bersifat *read-only* (tanpa kontrol ubah status manual dan tanpa menampilkan UUID internal `order.id`).
6. **Git Remote:**
   - Push hanya ke `origin` branch `main` (`https://github.com/masuden0000/hr41-LPPM.git`), jangan membuat branch lain dan jangan push/PR ke `upstream` kecuali diminta.

## Verifikasi & Dokumentasi Sebelum Selesai (Wajib)
1. **Typecheck, Lint & Build:** `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.
2. **Update Dokumentasi (Wajib setiap ada perubahan kode signifikan):**
   - Perbarui [README.md](./README.md) dan dokumen terkait di `docs/` ([01](./docs/01-arsitektur-dan-tema.md), [02](./docs/02-halaman-publik.md), [03](./docs/03-halaman-admin.md), serta changelog di [04](./docs/04-panduan-maintenance.md)) setiap kali menambah/mengubah route, komponen bersama, Zustand store, kontrak API ke backend, tema UI, atau tech stack/dependensi.
