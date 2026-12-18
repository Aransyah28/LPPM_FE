import type { ReactNode } from "react";

import { ShopAccountPage } from "@/components/shop/layout/shop-account-page";

export default function CartLayout({ children }: { children: ReactNode }) {
  return <ShopAccountPage title="Keranjang Belanja">{children}</ShopAccountPage>;
}
