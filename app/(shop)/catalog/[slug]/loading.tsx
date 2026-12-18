import { BackNavLink } from "@/components/shared/back-nav-link";
import { StoreLoading } from "@/components/shop/layout/store-loading";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import styles from "./product-detail.module.css";

export default function BookDetailsLoading() {
  return (
    <div className={cn(theme.storeTheme, "-mt-6")}>
      <div className={cn(theme.homeGutter, "pb-16 pt-5 sm:pt-7 md:pb-24")}>
        <div className="mb-5 sm:mb-7">
          <BackNavLink href="/catalog" label="Kembali ke Katalog" className={styles.back} />
        </div>
        <StoreLoading label="Memuat detail buku">
          <div className={styles.productGrid}>
            <Skeleton className={cn(styles.coverFrame, "rounded-none")} />
            <div className={styles.summary}>
              <Skeleton className="mb-3 h-5 w-36" />
              <Skeleton className="mb-2 h-9 w-4/5 md:h-12" />
              <Skeleton className="mt-3 h-6 w-2/5" />
              <div className={styles.purchase}>
                <Skeleton className="h-8 w-32" />
                <Skeleton className="mt-4 h-12 w-full sm:w-56" />
              </div>
              <Skeleton className="h-9 w-44" />
            </div>
          </div>
        </StoreLoading>
      </div>
    </div>
  );
}
