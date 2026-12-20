# 01 — Arsitektur, Tech Stack & Dual Theme Frontend

Dokumen ini memetakan tech stack, aliran permintaan HTTP, struktur folder, serta sistem tema ganda di **LPPM-FE**.

## Tech Stack & Dependensi Utama

| Lapisan | Teknologi / Library | Peran |
| --- | --- | --- |
| **Framework & Runtime** | Next.js `16.2.4` (App Router, Turbopack), React `19.2.4`, TypeScript `5` | Routing `(auth)`, `(shop)`, `admin`, `submissions`, SSR/CSR & static optimization |
| **Styling & UI System** | Tailwind CSS `v4` (`@tailwindcss/postcss`), `shadcn ^4.5.0` (`shadcn/tailwind.css`), `@base-ui/react 1.4.1`, `@radix-ui/react-slot 1.2.4`, `class-variance-authority 0.7.1`, `clsx 2.1.1`, `tailwind-merge 3.5.0`, `tw-animate-css 1.4.0`, `next-themes 0.4.6` | Primitif shadcn/ui (`components/ui/*`), utility `cn`, animasi, dan dual theme (Toko hangat & Admin `shadcn-admin`) |
| **State & Form** | Zustand `5.0.12`, React Hook Form `7.73.1`, `@hookform/resolvers 5.2.2`, `zod 4.3.6` | State per domain (`stores/*`), validasi schema form checkout, profil, login, dan produk admin |
| **Utilitas UX** | `use-debounce 10.1.1`, `lucide-react 1.11.0`, `sonner 2.0.7`, `date-fns 4.4.0`, `react-day-picker 10.0.3` | Debounced search `1,5 detik`, ikon, notifikasi toast, filter kalender & laporan |

## Aliran Request, Logic & State

```text
Render Layer (app/*, components/*)  ← JSX murni + DOM refs lokal
  └─▶ Controller Hooks (hooks/{auth,submissions,shop,admin}/*)  ← State, effects, handlers
       └─▶ Domain Logic & Store (lib/*, stores/*)  ← Pure TS, Zod, format/filter/sort
            └─▶ lib/api.ts (apiRequest / Bearer token) → Express /api/v1 → PostgreSQL / Supabase Storage
                 ├─▶ Role Publik: token localStorage ("lppm-auth-token")
                 └─▶ Role Admin: token sessionStorage ("lppm-admin-session")
```

- `apiRequest` (`lib/api.ts`) menormalisasi respons HTTP menjadi `{ ok, data, message, status, meta }` ke `NEXT_PUBLIC_API_URL` (fallback `http://localhost:8000/api/v1`; `.env.local` lokal memakai `http://localhost:8001/api/v1`).
- **Rekomendasi sesi & semantic search** memakai `apiRequest` tanpa token (`null`) ke `GET /books/search`, `GET /books/:id/similar`, `GET /recommendations/home`, `POST /recommendations/session/:sessionId/recommend`, serta event sesi (`POST/DELETE /recommendations/session/:sessionId/events*`) di `lib/shop/recommendations.ts`. ID sesi anonim (`lppm.rec_session`) dibuat di `lib/shop/session.ts`; *change bus* (`subscribeSessionChanges` + `useSyncExternalStore`) menyegarkan beranda, dialog pencarian, dan tombol umpan balik setelah setiap sinyal. Detail di [`../RECOMMENDATIONS.md`](../RECOMMENDATIONS.md).

## Sistem Dual Theme (`app/globals.css`, `components/app-providers.tsx`)

1. **Tema Toko Publik (`storeTheme`):**
   - Token `:root` default dan `<Skeleton>` (`bg-muted`) menggunakan palet hangat Store (`#fffefb` paper, `#f4f2eb` mat/skeleton, `#eef3ee` sage header, `#deded3` border, `#232b25` ink, `#263c32` aksen hijau, `#9b4833` terrakota).
   - `ShopLayout` dan `AuthLayout` dibungkus `theme.storeTheme` sejak SSR sehingga *hard refresh* di halaman publik bebas kilasan biru/cyan. Toast memakai `store-toast.module.css`.
2. **Tema Admin (`html.admin-theme`):**
   - `AppProviders` mengaktifkan `html.admin-theme` secara otomatis pada path `/admin/*` dan `/submissions` (`font-size: 90%`, font `Inter`, palet netral slate + dark mode via `next-themes`, toast `richColors`).

`AppProviders` mengaktifkan `expand` pada Toaster Sonner bersama agar notifikasi yang tampil bersamaan pada kedua tema tersusun vertikal di kanan atas.

## Peta Folder

| Lokasi | Tanggung jawab |
| --- | --- |
| `app/(auth)/` | Rute autentikasi pembeli (`/login`, `/register`, `/forgot-password`, `/verify-otp`, `/reset-password`) dengan `GuestGuard`, `auth-form-primitives.tsx`, `auth-form-styles.ts`, & `recovery-content.tsx` |
| `app/(shop)/` | Rute role publik (`/dashboard` + `for-you-section.tsx` "Rekomendasi untukmu", `/catalog`, `/catalog/[slug]`, `/cart`, `/checkout`, `/payment/virtual-account`, `/payment/success`, `/orders`, `/profile` + subpanel & `profile-section-primitives.tsx`) |
| `app/admin/` | Panel admin (`/admin/login`, `/admin`, `/admin/submissions/*`, `/admin/products/*`, `/admin/categories`, `/admin/orders/*`, `/admin/reports` + subkomponen modal/popover, `/admin/settings`) |
| `app/submissions/` | Formulir pengajuan terbuka (`page.tsx` + `submission-success-view.tsx`, tanpa `AdminGuard`) untuk penerusan data dari admin publisher ke e-commerce |
| `components/ui/` | Primitif shadcn/ui aktif (tanpa komponen sisa yang tidak terpakai) |
| `components/shared/` | `back-nav-link.tsx`, `book-cover.tsx`, `campus-icon.tsx` |
| `components/guards/` | `admin-guard.tsx`, `admin-guest-guard.tsx`, `guest-guard.tsx`, `shop-route-guard.tsx` |
| `components/shop/layout/` | `shop-header.tsx`, `shop-footer.tsx`, `shop-account-page.tsx`, `store-page-banner.tsx`, `store-loading.tsx`, `store-state.tsx`, `store-theme.module.css` (`+ .storeDialogShell`), `store-toast.module.css` |
| `components/shop/catalog/` | `product-card.tsx`, `book-type-icon.tsx`, `product-search-dialog.tsx` (`+ .module.css`) |
| `components/shop/checkout/` | `checkout-shell.tsx` (`+ .module.css`), `address-form-fields.tsx`, `address-sheet.tsx`, `payment-status-screen.tsx` |
| `components/admin/` | Komponen reusable panel admin & intake: `AdminSidebar`, `AdminPageHeader`, `AdminDataTable`, `AdminPagination`, `AdminSegmentedControl`, `AdminTableToolbar`, `AdminFormField`, `AffixInput`, `CollapsibleSectionCard`, `DateRangeFilterDialog`, `DebouncedSearchInput`, `DocumentPreviewDialog`, `FileAssetRow` (`+ PdfPreviewDropzone`), `InlineStatusCallout`, `KeywordTagInput`, `KpiStatCard`, `ProductFilterDialog`, `ProductForm` + `product-form/*`, `AnalyticsCharts`, `BookPriceCell`, `StatusBadge`, `SubmissionInfoSections`, `AdminSelectionBar`, `AdminLoadingSkeleton` *(seluruh komponen UI form/tabel bebas `admin-store` agar aman dipakai `/submissions`)* |
| `stores/` | `auth-store.ts`, `cart-store.ts`, `catalog-store.ts`, `order-store.ts`, `admin-store.ts` |
| `lib/` | Pure logic (tanpa JSX): shared (`api.ts`, `auth.ts`, `brand-assets.ts`, `file.ts`, `format.ts`, `submissions.ts`, `types.ts`, `utils.ts`), `lib/shop/` (`address.ts`, `cart.ts`, `catalog.ts`, `checkout.ts`, `discounts.ts`, `orders.ts`, `profile.ts`, `recommendations.ts`, `search.ts`, `session.ts`), `lib/admin/` (`categories.ts`, `charts.ts`, `dashboard.ts`, `orders.ts`, `product-form.ts`, `products.ts`, `report-utils.ts`, `reports-page.ts`, `selection.ts`, `settings.ts`, `submissions.ts`) |
| `hooks/` | Controller hooks stateful: shared (`use-admin-report.ts`, `use-catalog-request.ts`, `use-debounced-search.ts`, `use-hydrated.ts`), `hooks/auth/` (`use-auth-forms.ts`), `hooks/submissions/` (`use-submission-intake.ts`), `hooks/shop/` (`use-add-to-cart.ts`, `use-book-collections.ts`, `use-cart-page.ts`, `use-catalog-page.ts`, `use-checkout-page.ts`, `use-orders-page.ts`, `use-payment-pages.ts`, `use-product-detail.ts`, `use-product-search.ts`, `use-profile-page.ts`, `use-session-feedback.ts`, `use-session-recommendations.ts`), `hooks/admin/` (`use-admin-categories.ts`, `use-admin-dashboard.ts`, `use-admin-drafts.ts`, `use-admin-orders.ts`, `use-admin-product-pages.ts`, `use-admin-products.ts`, `use-admin-reports.ts`, `use-admin-settings.ts`, `use-admin-submissions.ts`, `use-date-range-filter.ts`, `use-product-filter-dialog.ts`, `use-product-form.ts`, `use-product-table-filters.ts`) |
| `public/images/` | Hanya aset gambar aktif: `icon_campus.webp` dan `home/{sorotan-1..3, promo-buku-pilihan}.webp` |
