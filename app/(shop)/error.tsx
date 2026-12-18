"use client";

import { RotateCw } from "lucide-react";
import Link from "next/link";

import { StoreStatePage, statePrimaryAction, stateSecondaryLink } from "@/components/shop/layout/store-state";
import { Button } from "@/components/ui/button";

export default function ShopError({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <StoreStatePage
      kind="error"
      title="Halaman gagal dimuat"
      description="Terjadi gangguan saat membuka halaman ini. Coba muat ulang atau kembali ke beranda."
    >
      <Button className={statePrimaryAction} onClick={unstable_retry}>
        <RotateCw aria-hidden="true" /> Coba lagi
      </Button>
      <Link href="/dashboard" className={stateSecondaryLink}>Ke Beranda</Link>
    </StoreStatePage>
  );
}
