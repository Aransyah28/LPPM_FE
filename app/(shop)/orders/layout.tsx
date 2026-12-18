import type { ReactNode } from "react";

import { ShopAccountPage } from "@/components/shop/shop-account-page";

export default function OrdersLayout({ children }: { children: ReactNode }) {
  return <ShopAccountPage title="Lacak Pesanan">{children}</ShopAccountPage>;
}
