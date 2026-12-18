"use client";

import { Copy, WalletCards } from "lucide-react";

import { CheckoutShell, CheckoutSummaryPanel } from "@/components/shop/checkout/checkout-shell";
import styles from "@/components/shop/checkout/checkout.module.css";
import { PaymentEmptyView, PaymentLoadingView } from "@/components/shop/checkout/payment-status-screen";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useVaPaymentPage } from "@/hooks/shop/use-payment-pages";
import { formatDate, formatRupiah, paymentMethodLabel } from "@/lib/format";

export default function VaPage() {
  const {
    isLoading,
    order,
    isWaitingPayment,
    summary,
    isConfirming,
    copyVa,
    confirmPaid,
  } = useVaPaymentPage();

  if (isLoading) {
    return <PaymentLoadingView message="Memuat instruksi pembayaran..." />;
  }

  if (!order || !isWaitingPayment || !summary) {
    return (
      <PaymentEmptyView
        title="Nomor VA Tidak Tersedia"
        description="Pesanan tidak ditemukan atau sudah diselesaikan pembayarannya."
      />
    );
  }

  const instructionsCard = (
    <div className={styles.thankCard}>
      <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-(--home-ink)">
        <WalletCards className="size-4 text-(--home-accent)" aria-hidden="true" />
        Instruksi Pembayaran
      </p>
      <ol className="list-inside list-decimal space-y-1.5 text-xs leading-relaxed text-(--home-muted)">
        <li>Salin nomor Virtual Account yang tertera di sebelah kiri.</li>
        <li>Buka aplikasi m-banking atau ATM Bank tujuan Anda.</li>
        <li>Pilih menu Transfer / Bayar Virtual Account.</li>
        <li>Masukkan nomor VA dan nominal sesuai total tagihan.</li>
        <li>Kembali ke halaman ini lalu tekan tombol konfirmasi pembayaran.</li>
      </ol>
    </div>
  );

  const summaryPanel = (
    <CheckoutSummaryPanel
      items={summary.summaryItems}
      rows={[
        { label: "Subtotal", value: formatRupiah(order.subtotal) },
        ...(summary.shippingFee > 0 ? [{ label: "Pengiriman", value: formatRupiah(summary.shippingFee) }] : []),
        { label: "Biaya Admin & Layanan", value: formatRupiah(summary.adminFee) },
      ]}
      totalLabel="Total Bayar"
      totalValue={formatRupiah(order.total)}
      extra={instructionsCard}
    />
  );

  return (
    <CheckoutShell summary={summaryPanel} summaryTotal={formatRupiah(order.total)}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--home-line) pb-4">
          <div>
            <p className="text-xs font-medium text-(--home-muted)">
              Pesanan #{order.orderNumber || order.id}
            </p>
            <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-(--home-ink)">
              Instruksi Pembayaran
            </h1>
          </div>
          <Badge className="rounded-md border border-(--home-line) bg-(--home-mat) text-(--home-accent)">
            Menunggu Pembayaran
          </Badge>
        </div>

        <section aria-labelledby="nomor-va-heading" className="space-y-3">
          <h2 id="nomor-va-heading" className={styles.sectionHeading}>
            Nomor Virtual Account
          </h2>
          <div className={styles.thankCard}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-(--home-muted)">
                  {paymentMethodLabel(order.paymentMethod)}
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-wider tabular-nums text-(--home-ink)">
                  {order.vaNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={copyVa}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-(--home-line) bg-(--home-paper) px-4 text-xs font-semibold text-(--home-ink) hover:border-(--home-accent) hover:bg-(--home-hero) hover:text-(--home-accent)"
              >
                <Copy className="size-3.5" aria-hidden="true" />
                Salin
              </button>
            </div>

            <dl className="mt-4 grid gap-2 border-t border-(--home-line) pt-3 text-xs text-(--home-muted)">
              <div className="flex justify-between gap-2">
                <dt>Nomor Pesanan</dt>
                <dd className="font-medium text-(--home-ink)">{order.orderNumber || order.id}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Dibuat pada</dt>
                <dd>{formatDate(order.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </section>

        <AlertDialog>
          <AlertDialogTrigger className={styles.primaryCta} disabled={isConfirming}>
            {isConfirming ? "Memverifikasi pembayaran..." : "Saya Sudah Bayar"}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Konfirmasi Pembayaran</AlertDialogTitle>
              <AlertDialogDescription>
                Lanjutkan jika pembayaran Virtual Account sudah berhasil dilakukan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction onClick={() => void confirmPaid()}>Ya, Sudah Bayar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </CheckoutShell>
  );
}
