<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# LPPM-FE Agent Guidelines

Untuk gambaran arsitektur menyeluruh (koneksi BE/DB, skema, dan riwayat perubahan), baca `../SSoT.md` dan `../AGENTS.md`.

## Konvensi Utama
- **Auth Admin vs Shop:** Admin memakai `sessionStorage` (`lppm-admin-session` di `stores/admin-store.ts`), sedangkan user toko memakai `localStorage` (`lppm-auth-token` di `lib/api.ts`).
- **Navigasi & Cache Admin:** `components/guards/admin-guard.tsx` memakai `hasCachedAdminData` agar perpindahan menu dengan data berumur `< 30 detik` tidak memblokir UI dengan `<AdminContentSkeleton />`.
- **Sidebar & Responsive:** `app/admin/layout.tsx` mengontrol `isSidebarCollapsed` dan menempelkan kelas `html.admin-theme` (palet netral slate + `Inter` + dark mode via `next-themes`); `components/admin/admin-sidebar.tsx` menggunakan inset `w-64`/`w-16`. Fokus responsif admin hanya **Desktop & Tablet**.
- **Pencarian Debounce:** Gunakan `DebouncedSearchInput` (`components/admin/debounced-search-input.tsx`, default `delayMs = 1500`, tanpa ikon tunggu).
- **Tipografi Admin:** Mengikuti skala `shadcn-admin` (`400/500/600/700` — judul halaman & KPI `24px`/`700`, judul kartu `16px`/`600`, teks & tabel `14px`, metadata & badge `12px`).
- **Verifikasi Sebelum Selesai:** `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.
