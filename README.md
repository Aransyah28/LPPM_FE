# LPPM Store — Blueprint Frontend

Dokumentasi arsitektur, tech stack, fitur/menu, dan panduan perawatan frontend **LPPM Store (UPNVJ Press)** secara mandiri di dalam repo `LPPM-FE`. Baca juga [aturan agent](AGENTS.md) sebelum memodifikasi kode.

## Indeks Dokumentasi (`docs/`)

| Dokumen | Fokus Bahasan |
| --- | --- |
| [docs/01-arsitektur-dan-tema.md](docs/01-arsitektur-dan-tema.md) | Tech stack & dependensi lengkap, alur request, pemisahan render/hooks/logic, Dual Theme (`storeTheme` vs `admin-theme`), dan peta folder |
| [docs/02-halaman-publik.md](docs/02-halaman-publik.md) | Arsitektur fitur & menu role publik (`/dashboard`, `/catalog`, `/cart`, `/checkout`, `/payment/*`, `/orders`, `/profile`, `(auth)`) + Zustand stores |
| [docs/03-halaman-admin.md](docs/03-halaman-admin.md) | Arsitektur fitur & menu admin (`/admin/*`) dan intake pengajuan terbuka (`/submissions`), cache, SSE, & komponen tabel/form |
| [docs/04-panduan-maintenance.md](docs/04-panduan-maintenance.md) | Setup `.env.local`, perintah verifikasi wajib (`tsc`, `lint`, `build`), checklist perubahan, dan changelog |

> **Fitur rekomendasi:** beranda "Rekomendasi untukmu", daftar "Untukmu" di dialog pencarian, buku serupa + tombol **Simpan**/**Tidak tertarik** di detail buku, dan pencarian semantik di `/catalog` memakai endpoint rekomendasi backend (`/recommendations/*`, `/books/:id/similar`, `/books/search`). Sesi anonim disimpan di `localStorage` (`lppm.rec_session`). Panduan lengkap: [`RECOMMENDATIONS.md`](RECOMMENDATIONS.md).

## Tech Stack Ringkas

- **Framework:** Next.js `16.2.4` (App Router, Turbopack), React `19.2.4`, TypeScript `5`
- **UI & Styling:** Tailwind CSS `v4`, `shadcn ^4.5.0`, `@base-ui/react 1.4.1`, `@radix-ui/react-slot 1.2.4`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`, `next-themes 0.4.6`
- **State, Form & Utilitas:** Zustand `5.0.12`, React Hook Form `7.73.1`, `@hookform/resolvers 5.2.2`, `zod 4.3.6`, `use-debounce 10.1.1`, `lucide-react 1.11.0`, `sonner 2.0.7`, `date-fns 4.4.0`, `react-day-picker 10.0.3`

Toast publik dan admin tersusun vertikal di kanan atas saat beberapa notifikasi tampil bersamaan.

## Menjalankan & Memverifikasi Secara Cepat

1. Siapkan Node.js `20.9+` dan jalankan `npm ci`.
2. Pastikan backend aktif (`LPPM-BE`), lalu buat `.env.local` berisi `NEXT_PUBLIC_API_URL=http://localhost:8001/api/v1` *(fallback `http://localhost:8000/api/v1`)*.
3. Jalankan `npm run dev` (atau `npm run build && npm run start`) pada `http://localhost:3000`.
4. Jalankan verifikasi penuh: `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.
