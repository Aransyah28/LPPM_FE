import Link from "next/link";

import { StoreStatePage, statePrimaryLink, stateSecondaryLink } from "@/components/shop/layout/store-state";

export default function BookNotFound() {
  return (
    <StoreStatePage
      kind="missing"
      title="Buku tidak ditemukan"
      description="Buku ini mungkin sudah tidak tersedia di etalase. Jelajahi buku lain di katalog LPPM Store."
    >
      <Link href="/catalog" className={statePrimaryLink}>Lihat Katalog</Link>
      <Link href="/dashboard" className={stateSecondaryLink}>Ke Beranda</Link>
    </StoreStatePage>
  );
}
