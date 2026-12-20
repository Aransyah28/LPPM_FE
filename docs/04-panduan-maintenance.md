# 04 — Panduan Maintenance, Verifikasi & Changelog Frontend

## Setup Lokal & Perintah Wajib

1. Siapkan Node.js `20.9+` dan jalankan `npm ci` di folder `LPPM-FE`.
2. Pastikan backend (`LPPM-BE`) berjalan, lalu buat `.env.local` berisi:
   - `NEXT_PUBLIC_API_URL=http://localhost:8001/api/v1` *(fallback kode adalah `http://localhost:8000/api/v1`; jangan pernah menaruh secret key di variabel `NEXT_PUBLIC_*`)*.
3. Perintah rutin:
   - `npm run dev` — Jalankan server development pada `http://localhost:3000`.
   - `npx next typegen && npx tsc --noEmit` — Regenerasi tipe route App Router & pemeriksaan TypeScript.
   - `npm run lint` — Menjalankan ESLint (`eslint-config-next`).
   - `npm run build` — Build produksi Next.js Turbopack.

## Checklist Sebelum Menyelesaikan Perubahan Kode

- [ ] Jika menambah/mengubah rute admin, periksa `getPageRequirements(path)` di `stores/admin-store.ts` serta breadcrumb di `app/admin/layout.tsx`.
- [ ] Pastikan tabel admin memakai `DEFAULT_ADMIN_PAGE_SIZE` (`15`) dan `AdminPagination` dengan `itemLabel` yang konsisten (`"Menampilkan n dari m <item>"`).
- [ ] Untuk rute publik, pastikan kontainer halaman dibungkus `storeTheme` (`components/shop/layout/store-theme.module.css`) agar *hard refresh* bebas kilasan warna cyan/biru.
- [ ] Hindari menduplikasi skema alamat atau komponen yang sudah tersedia di `lib/shop/address.ts` dan `components/shop/checkout/{address-form-fields,address-sheet}.tsx`.
- [ ] Pisahkan pure logic, skema Zod, filter/sorter, & mapper ke `lib/`, state/effect/handlers ke `hooks/`, dan simpan JSX saja di `app/` & `components/` (deklasikan `useRef` elemen DOM di komponen JSX, bukan di-return oleh hook).
- [ ] Fitur rekomendasi: sinyal sesi hanya dicatat lewat helper di `lib/shop/recommendations.ts` (`trackSearchSignal`, `trackBookSignal`, `recordSessionEvent`); permukaan rekomendasi baru cukup memakai `useSessionRecommendations` / `useBookFeedback` agar ikut tersegarkan oleh *change bus* (`notifySessionChanged`). Jangan memanggil sidecar langsung dari frontend.
- [ ] Jalankan `npx tsc --noEmit`, `npm run lint`, dan `npm run build`, lalu perbarui dokumen di `docs/` bila kontrak API, store, atau peta halaman berubah.

## Riwayat Perubahan Frontend (Changelog)

- **2026-12-20 (Semantic Search Lintas Bahasa, Rekomendasi Sesi & Umpan Balik Buku):**
  - Menambahkan sesi rekomendasi anonim di `localStorage` (`lppm.rec_session`) via `lib/shop/session.ts` serta klien endpoint rekomendasi + *change bus* (`subscribeSessionChanges`, `getSessionVersion`, `notifySessionChanged`) + pelacak sinyal (`trackSearchSignal`, `trackBookSignal`) di `lib/shop/recommendations.ts`.
  - Menambahkan `hooks/shop/use-session-recommendations.ts` (`useRecSessionId`, `useSessionVersion`, `useSessionRecommendations` dengan debounce `350 ms`) dan `hooks/shop/use-session-feedback.ts` (`useBookFeedback` untuk tombol **Simpan** / **Tidak tertarik**).
  - Beranda `/dashboard`: bagian baru **"Rekomendasi untukmu"** (`app/(shop)/dashboard/for-you-section.tsx`) memakai `GET /recommendations/home`, menampilkan alasan rekomendasi pada `ProductCard` (prop opsional `reason`), dan menyegarkan otomatis setelah pencarian/lihat/keranjang/simpan/tidak tertarik.
  - Dialog pencarian (`useProductSearchDialog` + `ProductSearchDialog`): daftar **"Untukmu"** saat input kosong, teks pencarian semantik lintas bahasa, dan pencatatan sinyal `search` hanya setelah query tenang `1200 ms`.
  - Detail buku (`/catalog/[slug]`, `useProductDetail`): mencatat sinyal `view`, memuat buku terkait dari `GET /books/:id/similar` (menggantikan rekomendasi lama `getRecommendedBooks` yang dihapus dari `lib/shop/catalog.ts`), serta tombol **Simpan** / **Tidak tertarik** yang saling eksklusif.
  - Etalase `/catalog` (`useCatalogPage`, `app/(shop)/catalog/page.tsx`): pencarian kata kunci memakai `GET /books/search` (limit `50`, hybrid semantik), urutan relevansi dipertahankan pada opsi `Terbaru`, baris status `Hasil paling relevan secara semantik untuk "<kata kunci>".`, dan sinyal `search` dicatat setelah pencarian berhasil.
  - `useAddToCart` mencatat sinyal `cart` setelah item berhasil masuk keranjang; tipe baru ditambahkan di `lib/types.ts` (`RecommendationEventType`, `RecommendationMeta`, `RecommendedBook`, `SessionEvent`, `RecommendationSession`, `SessionRecommendationPayload`). Panduan lengkap: [`../RECOMMENDATIONS.md`](../RECOMMENDATIONS.md).
- **2026-12-18 (Migrasi Direct Upload Supabase Storage via Signed Upload URL):**
  - Menghapus `fileToBase64` di `lib/file.ts` dan menambahkan helper bersama `uploadFileToSignedUrl` (`HTTP PUT` biner langsung ke Supabase Storage dengan `cache-control: 31536000`).
  - Memperbarui `submitPublicSubmission` (`lib/submissions.ts`) serta `uploadAdminProductImages` dan `uploadAdminProductPreview` (`stores/admin-store.ts`) agar meminta *signed upload URL* terlebih dahulu ke backend (`/submissions/public/sign-upload`, `/admin/uploads/product-images/sign`, `/admin/uploads/product-preview/sign`), mengunggah berkas langsung dari browser ke Supabase Storage, lalu mengirim URL publik hasil unggahan.
  - Menghapus batas buatan total `22 MB` base64 pada `/submissions` sehingga mengikuti batas per file (`25 MB/file`, maks. `15` berkas).
- **2026-12-18 (Perbaikan Minor UI Tabel Admin, Select Etalase & Pencarian):**
  - Merapikan pembatasan lebar kolom bagian dalam (`w-full max-w-[...] min-w-0` dan `truncate`) serta padding sel tabel `/admin/orders` dan `/admin/reports` (`Performa Produk` & `Daftar Pesanan pada Periode Laporan`) agar bebas *horizontal scroll* pada viewport `1280×800` saat sidebar terbuka.
  - Menambahkan aturan `appearance: none` lintas engine (`-webkit-appearance: none`, `-moz-appearance: none`, `::-ms-expand`, `::picker-icon`, serta utilitas `appearance-none`) pada `<select>` `/catalog` agar hanya ikon `<ChevronDown>` kustom yang tampil.
  - Menyamakan input `ProductSearchDialog` ke `type="text"` dengan `role="searchbox"` plus penyembunyian kontrol clear bawaan browser WebKit agar hanya satu tombol `X` (`Bersihkan kata kunci`) yang muncul.
- **2026-12-18 (Ekstraksi Komponen UI Reusable Role Admin, Intake & Publik):**
  - **Admin & `/submissions` (`components/admin/`):** Mengekstrak `DocumentPreviewDialog`, `AdminTableToolbar`, `AdminSegmentedControl`, `CollapsibleSectionCard`, `InlineStatusCallout`, `AffixInput`, `AdminFormField`, `KeywordTagInput`, `FileAssetRow` + `PdfPreviewDropzone`, dan `SubmissionInfoSections` (seluruhnya bebas import `admin-store` agar aman digunakan di `/submissions`).
  - **Role Publik & Auth:** Mengekstrak `StorePageBanner` (`components/shop/layout/store-page-banner.tsx`), `PaymentLoadingView`/`PaymentEmptyView` (`components/shop/checkout/payment-status-screen.tsx`), `ProfileSectionHeader`/`ProfileFormActions` (`app/(shop)/profile/profile-section-primitives.tsx`), `AuthPageHeader`/`AuthRootError`/`AuthTextField`/`AuthPasswordField` (`app/(auth)/auth-form-primitives.tsx`), serta `.storeDialogShell` di `components/shop/layout/store-theme.module.css` tanpa mengubah tampilan maupun spesifisitas CSS.
- **2026-12-18 (Pemisahan Layer Render UI vs Logic / Hooks / Domain Helpers):**
  - Memisahkan seluruh logika bisnis, validasi Zod, filter/sort/paginasi, geometri grafik SVG (`lib/admin/charts.ts`), kalkulasi diskon, dan pemetaan payload ke modul TypeScript murni di `lib/` (`lib/auth.ts`, `lib/submissions.ts`, `lib/file.ts`, `lib/shop/{cart,checkout,orders,profile,search}.ts`, `lib/admin/{categories,charts,dashboard,orders,product-form,products,reports-page,selection,settings,submissions}.ts`).
  - Memisahkan orkestrasi state, memoization, efek, toast, dan submit handler ke custom hooks per domain di `hooks/` (`hooks/auth/*`, `hooks/submissions/*`, `hooks/shop/*`, `hooks/admin/*`).
  - Memecah komponen/bagian UI besar menjadi subkomponen berfokus render JSX (`SubmissionSuccessView`, `ReportPeriodPopover`, `ReportProductModal`, `DateRangeFilterDialog`, dan `components/admin/product-form/*`) serta menyeragamkan ownership DOM `useRef` agar lulus penuh `react-hooks/refs`.
  - Memperbaiki beberapa karakter mojibake (`—`, `•`, `×`, `✕`) pada halaman Dashboard, Laporan, Pesanan, dan form produk admin.
- **2026-12-18:** Menampilkan toast publik dan admin sebagai daftar vertikal saat beberapa notifikasi aktif bersamaan.
- **2026-12-18 (Perapihan Struktur Role Publik, Pemecahan Komponen & Dokumentasi `docs/01..04`):**
  - Menghapus file, store, komponen, dan aset mati (`stores/submission-store.ts`, `lib/report-data.ts`, `components/shop/book-card.tsx`, `components/shop/order-summary-card.tsx`, `components/guards/auth-guard.tsx`, `components/ui/{avatar,separator}.tsx`, `app/(shop)/payment/page.tsx`, `public/books/*`, `public/images/universitas.webp`, 5 SVG sisa `create-next-app`, `CLAUDE.md`, `docs/superpowers/`, serta paket `cn` di `package.json`).
  - Melebur `stores/profile-store.ts` langsung ke `useAuthStore` di `app/(shop)/profile/page.tsx`.
  - Merapikan modul menjadi `lib/brand-assets.ts` (eks `mock-content.ts`), `lib/shop/*`, `lib/admin/report-utils.ts`, `components/shared/campus-icon.tsx`, dan mengelompokkan `components/shop/` ke `layout/`, `catalog/`, serta `checkout/`.
  - Mengekstrak komponen reusable `AddressFormFields` & `AddressSheet` (`components/shop/checkout/`) dan memecah `app/(shop)/profile/page.tsx` menjadi `profile-identity-panel.tsx` & `profile-security-panel.tsx`.
  - Memecah `docs/DATA-DAN-HALAMAN.md` menjadi 4 dokumentasi modular (`docs/01-arsitektur-dan-tema.md` s.d. `docs/04-panduan-maintenance.md`).
- **2026-12-18 (Pembukaan `/submissions`, Sinkronisasi Cart & Perbaikan Hard-Refresh Tema):**
  - Melepas `AdminGuard` (`app/submissions/layout.tsx`) dan token admin pada `app/submissions/page.tsx` agar formulir intake publisher dapat dibuka langsung.
  - Menyambungkan `cart-store` ke `/api/v1/cart*` dan harga katalog terkini; menyelaraskan toast toko (`store-toast.module.css`) serta `:root` / `<Skeleton>` / `ShopLayout` agar *hard refresh* rute publik bebas kilasan biru-cyan.
  - Menghapus tampilan UUID internal (`order.id`) dan menyelaraskan perataan kolom *Status Pesanan* pada `/admin/orders/[orderNumber]`.
- **2026-12-17:** Menambahkan dialog pencarian semantik (`ProductSearchDialog` → `GET /books/search` + highlight keyword), menyelaraskan cart & checkout/thank-you bergaya Nokshi/Shopify, membatasi pagination etalase maks 15 buku, lightbox zoom detail produk, dan menyempurnakan beranda publik `/dashboard`.
- **2026-12-16:** Redesign panel admin bergaya `shadcn-admin` (`html.admin-theme` skala `90%`, font `Inter`), pembersihan topbar/sidebar, 15 baris paginasi seragam, fitur diskon massal & bulk delete kategori, `Dokumen Preview` PDF & `Gambar Produk`, serta tab `Ubah Password` / `Ubah Email`.
