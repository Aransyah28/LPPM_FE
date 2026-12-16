<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# LPPM-FE Agent Guidelines

Untuk gambaran arsitektur menyeluruh (koneksi BE/DB, skema, dan riwayat perubahan), baca `../SSoT.md` dan `../AGENTS.md`.

## Konvensi Utama
- **Auth Admin vs Shop:** Admin memakai `sessionStorage` (`lppm-admin-session` di `stores/admin-store.ts`), sedangkan user toko memakai `localStorage` (`lppm-auth-token` di `lib/api.ts`).
- **Navigasi & Cache Admin:** `components/guards/admin-guard.tsx` memakai `hasCachedAdminData` agar perpindahan menu dengan data berumur `< 30 detik` tidak memblokir UI dengan `<AdminContentSkeleton />`.
- **Sidebar & Responsive:** `app/admin/layout.tsx` mengontrol `isSidebarCollapsed`; `components/admin/admin-sidebar.tsx` menggunakan posisi `fixed inset-y-0 left-0 h-screen`. Fokus responsif admin hanya **Desktop & Tablet**.
- **Pencarian Debounce:** Gunakan `DebouncedSearchInput` (`components/admin/debounced-search-input.tsx`, default `delayMs = 1500`, tanpa ikon tunggu).
- **Tipografi Admin:** Maksimal 3 bobot (`font-normal`, `font-medium`, `font-bold` hanya untuk header utama).
- **Verifikasi Sebelum Selesai:** `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.
