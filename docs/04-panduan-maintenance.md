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
- [ ] Jalankan `npx tsc --noEmit`, `npm run lint`, dan `npm run build`, lalu perbarui dokumen di `docs/` bila kontrak API, store, atau peta halaman berubah.

## Riwayat Perubahan Frontend (Changelog)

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
