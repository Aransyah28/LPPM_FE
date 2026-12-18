import Link from "next/link";

import { ShopHeader } from "@/components/shop/layout/shop-header";
import { StoreStatePage, statePrimaryLink, stateSecondaryLink } from "@/components/shop/layout/store-state";

export default function NotFound() {
  return (
    <>
      <ShopHeader storePage />
      <main className="pt-6">
        <StoreStatePage
          kind="missing"
          title="Halaman tidak ditemukan"
          description="Alamat ini mungkin berubah atau sudah tidak tersedia. Anda bisa kembali ke beranda atau membuka katalog buku."
        >
          <Link href="/dashboard" className={statePrimaryLink}>Ke Beranda</Link>
          <Link href="/catalog" className={stateSecondaryLink}>Lihat Katalog</Link>
        </StoreStatePage>
      </main>
    </>
  );
}
