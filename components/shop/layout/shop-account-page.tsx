import type { ReactNode } from "react";

import { ShopRouteGuard } from "@/components/guards/shop-route-guard";
import { ShopFooter } from "@/components/shop/layout/shop-footer";
import { StoreLoading } from "@/components/shop/layout/store-loading";
import { StorePageBanner } from "@/components/shop/layout/store-page-banner";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function ShopAccountLoading({ label }: { label: string }) {
  return (
    <StoreLoading label={label}>
      <div className="space-y-4">
        <Skeleton className="h-12 rounded-none" />
        <Skeleton className="h-32 rounded-none" />
        <Skeleton className="h-32 rounded-none" />
      </div>
    </StoreLoading>
  );
}

export function ShopAccountPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={cn(theme.storeTheme, "-mt-6")}>
      <StorePageBanner title={title} />
      <div className={cn(theme.homeGutter, "min-h-[40vh] pb-16 pt-7 sm:pt-10 md:pb-24")}>
        <ShopRouteGuard fallback={<ShopAccountLoading label="Memuat sesi" />}>{children}</ShopRouteGuard>
      </div>
      <ShopFooter contentClassName={theme.homeGutter} />
    </div>
  );
}
