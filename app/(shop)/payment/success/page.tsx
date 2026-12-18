"use client";

import { Check, CheckCircle2 } from "lucide-react";
import Link from "next/link";

import { CheckoutShell, CheckoutSummaryPanel } from "@/components/shop/checkout/checkout-shell";
import styles from "@/components/shop/checkout/checkout.module.css";
import { PaymentEmptyView, PaymentLoadingView } from "@/components/shop/checkout/payment-status-screen";
import { Badge } from "@/components/ui/badge";
import { usePaymentSuccessPage } from "@/hooks/shop/use-payment-pages";
import { formatDate, formatRupiah, paymentMethodLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function PaymentSuccessPage() {
  const { isLoading, order, isPaidOrder, summary } = usePaymentSuccessPage();

  if (isLoading) {
    return <PaymentLoadingView message="Memuat konfirmasi pesanan..." />;
  }

  if (!order || !isPaidOrder || !summary) {
    return (
      <PaymentEmptyView
        title="Data pembayaran tidak ditemukan"
        description="Pesanan belum dibayar atau tautan konfirmasi tidak valid."
      />
    );
  }

  const summaryPanel = (
    <CheckoutSummaryPanel
      items={summary.summaryItems}
      rows={[
        { label: "Subtotal", value: formatRupiah(order.subtotal) },
        ...(summary.shippingFee > 0 ? [{ label: "Ongkos Kirim", value: formatRupiah(summary.shippingFee) }] : []),
        { label: "Biaya Admin & Layanan", value: formatRupiah(summary.adminFee) },
      ]}
      totalLabel="Total Dibayar"
      totalValue={formatRupiah(order.total)}
    />
  );

  return (
    <CheckoutShell summary={summaryPanel} summaryTotal={formatRupiah(order.total)}>
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <div className="mt-0.5 grid size-12 shrink-0 place-items-center rounded-full border-2 border-(--home-button) text-(--home-button)">
            <Check className="size-6" strokeWidth={2.25} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-(--home-muted)">
              Konfirmasi #{order.orderNumber || order.id}
            </p>
            <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-(--home-ink)">
              Terima kasih, {summary.recipientName}!
            </h1>
          </div>
        </div>

        <section aria-labelledby="status-konfirmasi" className={styles.thankCard}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 id="status-konfirmasi" className="text-base font-semibold text-(--home-ink)">
                Pesanan Anda telah dikonfirmasi
              </h2>
              <p className="text-sm leading-relaxed text-(--home-muted)">
                Pembayaran telah diverifikasi pada {formatDate(order.paidAt || order.createdAt)}. Kami akan segera menyiapkan pengiriman buku Anda.
              </p>
            </div>
            <Badge className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              LUNAS
            </Badge>
          </div>
        </section>

        <section aria-labelledby="detail-pesanan-heading" className={styles.thankCard}>
          <h2 id="detail-pesanan-heading" className="mb-4 text-base font-semibold text-(--home-ink)">
            Detail Pesanan
          </h2>

          <div className="grid gap-5 text-sm sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold text-(--home-muted)">Informasi Kontak</h3>
              <p className="mt-1 font-medium text-(--home-ink)">
                {order.customerName || summary.recipientName}
              </p>
              {order.customerEmail ? (
                <p className="mt-0.5 text-(--home-muted)">{order.customerEmail}</p>
              ) : null}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-(--home-muted)">Metode Pembayaran</h3>
              <p className="mt-1 font-medium text-(--home-ink)">
                {paymentMethodLabel(order.paymentMethod)} —{" "}
                <span className="tabular-nums">{formatRupiah(order.total)}</span>
              </p>
              {order.vaNumber ? (
                <p className="mt-0.5 text-xs tabular-nums text-(--home-muted)">
                  VA: {order.vaNumber}
                </p>
              ) : null}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-(--home-muted)">Alamat Pengiriman</h3>
              <p className="mt-1 font-medium text-(--home-ink)">{summary.recipientName}</p>
              {order.address?.telepon ? (
                <p className="text-(--home-muted)">{order.address.telepon}</p>
              ) : null}
              <p className="mt-0.5 text-(--home-muted)">{order.address?.alamatLengkap}</p>
              <p className="text-(--home-muted)">
                {[order.address?.kota, order.address?.provinsi, order.address?.kodePos]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-(--home-muted)">Metode Pengiriman</h3>
              <p className="mt-1 font-medium text-(--home-ink)">
                {order.shipping?.courier ?? "Kurir belum tercatat"}
              </p>
              <p className="mt-0.5 text-xs text-(--home-muted)">
                Nomor Pesanan: {order.orderNumber || order.id}
              </p>
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={`/orders?orderId=${encodeURIComponent(order.id)}`}
            className={styles.secondaryLink}
          >
            Lacak Pesanan
          </Link>
          <Link
            href="/catalog"
            className={cn(styles.primaryCta, styles.thankContinueCta)}
          >
            Lanjut Belanja
          </Link>
        </div>
      </div>
    </CheckoutShell>
  );
}
