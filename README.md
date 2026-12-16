# LPPM Store — Blueprint Frontend

Dokumen ini menjelaskan struktur dan alur frontend LPPM Store untuk developer dan AI. Gunakan bersama [aturan agent](AGENTS.md). Kontrak API dan database dijelaskan di [blueprint backend](../LPPM-BE/README.md) jika kedua repo berada dalam workspace yang sama. Ketika implementasi berubah, perbarui bagian terkait di dokumen ini.

Untuk sumber data setiap halaman dan alur per fitur, baca [Peta Data dan Halaman](docs/DATA-DAN-HALAMAN.md).

## Gambaran sistem

Frontend memakai Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, dan Zustand. Browser mengirim request ke Express API. Backend bertanggung jawab atas otorisasi, aturan bisnis, dan penyimpanan PostgreSQL. UI admin mengelola pengajuan, produk, kategori, pesanan, dan laporan. Halaman toko menangani katalog, keranjang, checkout, dan profil.

```text
Browser → Next.js UI → lib/api.ts → Express /api → PostgreSQL
                   ↘ Zustand stores       ↘ Storage lampiran
```

## Menjalankan lokal

1. Siapkan Node.js 20.9 atau lebih baru sesuai persyaratan Next.js yang terpasang, lalu instal dependensi dengan `npm ci`.
2. Siapkan backend sesuai README backend. Buat `.env.local` di root FE, misalnya `NEXT_PUBLIC_API_URL=http://localhost:8001/api`. Tanpa variabel ini, `lib/api.ts` menggunakan `http://localhost:8000/api`.
3. Jalankan `npm run dev`, lalu buka `http://localhost:3000`. Login admin tersedia di `/admin/login`.
4. Untuk pemeriksaan perubahan, jalankan `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.

Alamat API harus dapat diakses browser pengguna. Pengaturan CORS backend harus mengizinkan origin frontend. Jangan menyimpan rahasia di variabel `NEXT_PUBLIC_*`, karena nilainya tersedia di browser.

## Peta folder

| Lokasi | Tanggung jawab |
| --- | --- |
| `app/(auth)` | Registrasi, login, lupa password, OTP, reset password |
| `app/(shop)` | Dashboard pembeli, etalase, keranjang, checkout, pembayaran, pesanan, profil |
| `app/admin` | Halaman login dan operasional admin |
| `app/pengajuan` | Formulir pengajuan publik |
| `components/ui` | Komponen UI dasar |
| `components/admin`, `components/shop`, `components/shared` | Komponen sesuai domain dan komponen bersama |
| `components/guards` | Perlindungan navigasi sesuai sesi dan role |
| `stores` | State dan interaksi data, dipisah menurut domain |
| `lib/api.ts`, `lib/types.ts` | HTTP client dan tipe data FE |
| `hooks` | Logika React bersama, termasuk adaptasi data laporan admin |
| `public` | Aset statis |
| `docs/superpowers` | Rencana dan spesifikasi historis, periksa status dan kode sebelum memakainya |

## Autentikasi dan state

- `lib/api.ts` menambahkan Bearer token, mengirim request, dan mengubah respons menjadi `{ ok, data, message, status, meta }`.
- Sesi pembeli menggunakan `lppm-auth-token` di `localStorage` dan `stores/auth-store.ts`.
- Admin menggunakan `lppm-admin-session` di `sessionStorage`, dikelola oleh `stores/admin-store.ts`. Login memanggil `POST /auth/admin/login`; guard memvalidasi role dan mengambil data yang dibutuhkan halaman. Logout menghapus sesi dan state admin.
- `loadAdminPage` memuat buku, kategori, pesanan, atau pengajuan berdasarkan route. Data disimpan dalam memori dengan TTL 30 detik. Data yang pernah dimuat dapat ditampilkan sambil diperbarui. Respons yang datang setelah sesi berubah dibuang.
- Store katalog, keranjang, pesanan, profil, dan pengajuan menangani domain toko masing-masing. Periksa inisialisasi store dan pemanggilan API sebelum menganggap sebuah halaman memakai data server. File `lib/mock-content.ts` dan `lib/report-data.ts` ada sebagai data contoh, bukan bukti sumber data setiap halaman.

## Alur admin

1. Admin login → token dan profil disimpan → guard memuat resource sesuai halaman.
2. Pengajuan dapat dilihat dan diproses. Form produk dapat diisi dari pengajuan dan disimpan sebagai draft.
3. Produk dikelola melalui endpoint admin dan status `draft`, `published`, atau `archived`. Kategori dikelola pada menu terpisah.
4. Pesanan dibaca dari API. Dashboard dan laporan mengadaptasi data buku, kategori, dan pesanan melalui `hooks/use-admin-report.ts` dan `lib/report-utils.ts`.
5. Pengajuan publik baru dapat memberi sinyal melalui SSE `/admin/submissions/stream`. Klien berlangganan dengan token admin dan mencoba tersambung kembali setelah gangguan.

## Kontrak pengembangan

- Sumber kontrak request dan validasi adalah route dan schema Zod backend. Cocokkan tipe di `lib/types.ts` serta bentuk respons sebelum mengubah halaman.
- Tunggu hasil mutasi sebelum menampilkan sukses. Perbarui atau muat ulang cache terkait setelah perubahan berhasil.
- Periksa guard, cache, loading, dan error ketika mengubah alur data admin. Pertahankan `hasCachedAdminData` dan TTL sebagaimana diatur AGENTS.
- Gunakan komponen bersama yang sudah ada, termasuk `DebouncedSearchInput` untuk pencarian admin dan `AdminPageHeader` untuk judul halaman.
- Login, pembayaran, dan unggahan perlu diuji terhadap backend dan data uji yang sesuai. Build berhasil sendiri tidak membuktikan alur lintas layanan.

## Catatan dokumentasi

`.gemini/styleguide.md` dan workflow lama di `.agent/workflows/` dapat berisi asumsi dari fase prototipe. Verifikasi terhadap kode dan blueprint ini sebelum menjalankan perintahnya. Khusus workflow OpenAPI, perintahnya menunjuk proyek lain dan belum menjadi prosedur LPPM.
