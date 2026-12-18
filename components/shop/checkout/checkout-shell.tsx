"use client";

import { ChevronDown, ChevronUp, CreditCard, ShoppingBag } from "lucide-react";
import { useState, type ReactNode } from "react";

import { BookCover } from "@/components/shared/book-cover";
import theme from "@/components/shop/layout/store-theme.module.css";
import { CHECKOUT_PAYMENT_METHOD } from "@/lib/shop/checkout";
import { formatRupiah, paymentMethodLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import styles from "./checkout.module.css";

export function CheckoutPaymentMethod() {
  return (
    <div className={styles.shippingInfoBox}>
      <div className="flex items-center gap-3">
        <CreditCard className="size-5 shrink-0 text-(--home-accent)" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-(--home-ink)">
            {paymentMethodLabel(CHECKOUT_PAYMENT_METHOD)}
          </p>
          <p className="text-xs text-(--home-muted)">Bayar menggunakan nomor virtual account.</p>
        </div>
      </div>
    </div>
  );
}

export type CheckoutSummaryItem = {
  id: string;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  qty: number;
  lineTotal: number;
};

export type CheckoutCostRow = {
  label: string;
  value: string;
  mutedValue?: boolean;
};

type CheckoutSummaryPanelProps = {
  items: CheckoutSummaryItem[];
  rows: CheckoutCostRow[];
  totalLabel?: string;
  totalValue: string;
  extra?: ReactNode;
};

export function CheckoutSummaryPanel({
  items,
  rows,
  totalLabel = "Total",
  totalValue,
  extra,
}: CheckoutSummaryPanelProps) {
  return (
    <div>
      {items.length > 0 ? (
        <ul className="space-y-4" aria-label="Item dalam pesanan">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3.5">
              <div className={styles.summaryThumb}>
                <div className="relative h-full w-full overflow-hidden rounded-[7px]">
                  <BookCover
                    src={item.coverUrl || ""}
                    alt={item.title}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <span className={styles.summaryQtyBadge} aria-label={`Jumlah ${item.qty}`}>
                  {item.qty}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium leading-snug text-(--home-ink)">
                  {item.title}
                </p>
                {item.subtitle ? (
                  <p className="mt-0.5 truncate text-xs text-(--home-muted)">{item.subtitle}</p>
                ) : null}
              </div>

              <p className="shrink-0 text-sm font-medium tabular-nums text-(--home-ink)">
                {formatRupiah(item.lineTotal)}
              </p>
            </li>
          ))}
        </ul>
      ) : null}

      <div className={cn("space-y-2.5 text-sm", items.length > 0 && "mt-6 border-t border-(--home-line) pt-5")}>
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4">
            <span className="text-(--home-ink)">{row.label}</span>
            <span
              className={cn(
                "tabular-nums",
                row.mutedValue ? "text-xs text-(--home-muted)" : "font-medium text-(--home-ink)"
              )}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-(--home-line) pt-4">
        <span className="text-base font-semibold text-(--home-ink)">{totalLabel}</span>
        <div className="flex items-baseline gap-1.5">
          <span className="text-xs font-medium text-(--home-muted)">IDR</span>
          <span className="text-lg font-semibold tracking-tight tabular-nums text-(--home-ink)">
            {totalValue}
          </span>
        </div>
      </div>

      {extra ? <div className="mt-6">{extra}</div> : null}
    </div>
  );
}

export function CheckoutShell({
  children,
  summary,
  summaryTotal,
}: {
  children: ReactNode;
  summary: ReactNode;
  summaryTotal: string;
}) {
  const [summaryOpen, setSummaryOpen] = useState(false);

  return (
    <div className={cn(theme.storeTheme, styles.shell, "-mt-6")}>
      {/* Tablet / small-screen collapsible top order summary bar */}
      <div className={styles.mobileSummaryBar}>
        <button
          type="button"
          onClick={() => setSummaryOpen((prev) => !prev)}
          aria-expanded={summaryOpen}
          className={styles.mobileSummaryButton}
        >
          <span className="inline-flex items-center gap-2 text-sm font-medium text-(--home-accent)">
            <ShoppingBag className="size-4" aria-hidden="true" />
            <span>{summaryOpen ? "Sembunyikan ringkasan pesanan" : "Tampilkan ringkasan pesanan"}</span>
            {summaryOpen ? (
              <ChevronUp className="size-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-4" aria-hidden="true" />
            )}
          </span>
          <span className="text-base font-semibold tabular-nums text-(--home-ink)">
            {summaryTotal}
          </span>
        </button>

        {summaryOpen ? (
          <div className={styles.mobileSummaryPanel}>
            <div className={styles.mobileSummaryInner}>{summary}</div>
          </div>
        ) : null}
      </div>

      <div className={styles.splitGrid}>
        <section className={styles.mainPane}>
          <div className={styles.mainInner}>
            {children}
            <p className={styles.footerNote}>
              LPPM UPNVJ Store Â· Pembayaran Virtual Account terverifikasi &amp; terenkripsi
            </p>
          </div>
        </section>

        <aside className={styles.asidePane} aria-label="Ringkasan pesanan">
          <div className={styles.asideInner}>{summary}</div>
        </aside>
      </div>
    </div>
  );
}
