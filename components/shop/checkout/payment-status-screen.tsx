import Link from "next/link";

import styles from "@/components/shop/checkout/checkout.module.css";
import { cn } from "@/lib/utils";

export function PaymentLoadingView({ message }: { message: string }) {
  return (
    <div className={cn(styles.shell, "grid min-h-[55vh] place-items-center px-5 py-12 -mt-6")}>
      <p className="text-sm text-(--home-muted)">{message}</p>
    </div>
  );
}

export function PaymentEmptyView({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className={cn(styles.shell, "grid min-h-[55vh] place-items-center px-5 py-12 -mt-6")}>
      <div className={cn(styles.thankCard, "w-full max-w-md p-8 text-center")}>
        <h1 className="text-lg font-semibold text-(--home-ink)">{title}</h1>
        <p className="mt-2 text-sm text-(--home-muted)">{description}</p>
        <div className="mt-6">
          <Link href="/catalog" className={styles.primaryCta}>
            Kembali ke Etalase
          </Link>
        </div>
      </div>
    </div>
  );
}
