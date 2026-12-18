# 02 — Arsitektur Fitur, Menu & Penyimpanan Role Publik

Dokumen ini memetakan seluruh rute halaman pembeli/publik (`app/`, `app/(auth)/`, `app/(shop)/`), komponen terkait, state Zustand, serta endpoint backend `/api/v1` yang digunakan.

## Penyimpanan State & Sinkronisasi (`stores/`)

| Store / Kunci | Penyimpanan & Masa Hidup | Perilaku Sinkronisasi |
| --- | --- | --- |
| `auth-store` (`lppm-auth-v1`, `lppm-auth-token`) | `localStorage` | Login, registrasi, lupa password/OTP, profil, dan alamat tersambung ke `/auth/*`, `/profile*`, `/addresses*`. `ensureValidSession()` memvalidasi JWT via `GET /auth/me` saat guard berjalan dan membersihkan token kedaluwarsa otomatis. |
| `cart-store` (`lppm-cart`) | DB `/api/v1/cart*` + `localStorage` | Item keranjang (`maks. 99 unit/buku`) dan harga terbaru katalog disinkronkan penuh ke backend (`GET/POST/PATCH/DELETE /cart*`), dikurangi saat checkout (`consumeOrderedItems`), dan dikosongkan saat logout/sesi berakhir. Hanya pilihan centang checkbox (`selectedBookIds`) yang disimpan di browser. |
| `catalog-store` (`lppm-catalog-storage`) | `localStorage` | Menyimpan cache objek buku `published` hasil API untuk kebutuhan keranjang dan ringkasan checkout. |
| `order-store` (`lppm-order-v2`) | `localStorage` + API `/orders*` | Menyimpan draft `checkoutAddress` sementara di browser; pembuatan pesanan memanggil `POST /orders` dan konfirmasi VA memanggil `POST /orders/:id/pay`. |

## Peta Menu & Halaman Publik

### 1. Rute Tamu & Etalase (`/` → `/dashboard`, `/catalog`)

| Route Halaman | Komponen & Helper Utama | Endpoint & Perilaku |
| --- | --- | --- |
| `/` | `app/page.tsx` | Mengarahkan seluruh pengunjung (tamu maupun pengguna login) langsung ke `/dashboard`. |
| `/dashboard` | `HomeHero` (`lib/brand-assets.ts`), `BookCollections`, `useBookCollections`, `ProductCard`, `ShopFooter` | Terbuka tanpa login. Banner 3 slide lokal berputar setiap 4 detik; tab koleksi (`Terlaris`, `Promo`, `Terbaru`) membaca `GET /book-collections` (tab awal `Terbaru`) dengan banner promo aktif dan retry bila gagal. |
| `/catalog` | `useCatalogPage`, `StorePageBanner`, `ProductCard`, `ProductSearchDialog` (`useProductSearchDialog` + `theme.storeDialogShell` + `lib/shop/search.ts`), `BookGridSkeleton`, `lib/shop/catalog.ts` | Terbuka tanpa login. Memuat semua halaman `GET /books` (`15` buku/halaman), filter kategori, urutan, dan pencarian debounce `1,5 detik` (atau `Enter`). Dialog Search menjalankan semantic search ke `GET /books/search` dengan highlight kata kunci cocok pada judul & sinopsis. |
| `/catalog/[slug]` | `useProductDetail`, `ProductGallery` (`theme.storeDialogShell`), `ProductCard`, `lib/shop/{catalog,discounts}.ts` | Terbuka tanpa login. Memanggil `GET /books/:id` (`slug` atau UUID), menampilkan galeri + lightbox zoom, tombol preview/unduh PDF, rekomendasi, dan tombol tambah ke keranjang (`useAddToCart`; tamu diarahkan ke `/login`). |

### 2. Rute Autentikasi (`app/(auth)/`)

| Route Halaman | Komponen & Helper Utama | Endpoint & Perilaku |
| --- | --- | --- |
| `/login`, `/register` | `AuthLayout`, `GuestGuard`, `StoreLoading`, `AuthPageHeader`, `AuthTextField`, `AuthPasswordField`, `AuthRootError`, `useLoginForm`, `useRegisterForm`, `lib/auth.ts` | `POST /auth/login` atau `POST /auth/register` (nama, alamat awal opsional, email, password), menyimpan profil & `lppm-auth-token`, lalu masuk ke `/dashboard`. |
| `/forgot-password`, `/verify-otp`, `/reset-password` | `AuthLayout`, `GuestGuard`, `RecoveryContent`, `AuthPageHeader`, `AuthTextField`, `AuthPasswordField`, `AuthRootError`, `useForgotPasswordForm`, `useVerifyOtpForm`, `useResetPasswordForm`, `lib/auth.ts` | Alur `POST /auth/forgot-password` → `POST /auth/verify-otp` → `POST /auth/reset-password`; konteks pemulihan hanya berada di memori tab (`auth-store`). |

### 3. Rute Akun & Transaksi Pembeli (`app/(shop)/` Terproteksi `ShopRouteGuard`)

| Route Halaman | Komponen & Helper Utama | Endpoint & Perilaku |
| --- | --- | --- |
| `/cart` | `useCartPage`, `ShopAccountPage` (`StorePageBanner`), `useCartStore`, `lib/shop/{cart,catalog}.ts` | Judul & footer dirender oleh layout di luar skeleton sesi. Mendukung pilih semua/sebagian checkbox, ubah qty (`1`–`99`), hapus item/kosongkan, dan infinite scroll `10` item per batch; badge header menghitung jumlah judul item. |
| `/checkout` | `useCheckoutPage`, `CheckoutShell`, `AddressFormFields`, `AddressSheet`, `lib/shop/{address,checkout}.ts` | Menampilkan alamat tersimpan (beserta edit sheet bila alamat belum lengkap) atau formulir alamat baru, kurir `J&T Express Indonesia` (`Rp25.000`), Biaya Admin `Rp15.000`, metode tetap `BNI_VA`, dan submit ke `POST /orders` lalu langsung mengarahkan ke `/payment/virtual-account?orderId=...`. |
| `/payment/virtual-account` | `useVaPaymentPage`, `CheckoutShell`, `PaymentStatusScreen`, `AlertDialog`, `lib/shop/orders.ts` | Membaca instruksi VA lewat `GET /orders/:id`; tombol konfirmasi bayar memanggil `POST /orders/:id/pay` dan mengarahkan ke `/payment/success`. |
| `/payment/success` | `usePaymentSuccessPage`, `CheckoutShell`, `PaymentStatusScreen`, `lib/shop/orders.ts` | Membaca detail pesanan via `?orderId=...` (`GET /orders/:id`) dan menampilkan ringkasan pembayaran selesai. |
| `/orders` | `useOrdersPage`, `ShopAccountPage` (`StorePageBanner`), `lib/shop/orders.ts` | Memuat semua halaman `GET /orders` akun aktif; pencarian berdasarkan nomor pesanan atau judul buku; detail menampilkan alamat, pembayaran, nomor resi, serta riwayat tracking dari ekspedisi/BE. |
| `/profile` | `useProfilePage`, `StorePageBanner`, `ProfileSectionHeader`, `ProfileFormActions`, `ProfileIdentityPanel`, `ProfileSecurityPanel`, `AddressSheet`, `lib/shop/profile.ts` | Tab **Identitas Diri** (edit nama/email via `PATCH /profile`, kelola maks. 5 alamat via `/addresses*`) dan tab **Keamanan** (ubah kata sandi via `PATCH /profile/password`). |
