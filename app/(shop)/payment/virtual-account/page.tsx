"use client";

import { Copy, WalletCards } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { CheckoutShell, CheckoutSummaryPanel, type CheckoutSummaryItem } from "@/components/shop/checkout/checkout-shell";
import styles from "@/components/shop/checkout/checkout.module.css";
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
import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { fetchOrder } from "@/lib/shop/orders";
import { formatDate, formatRupiah, paymentMethodLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useOrderStore } from "@/stores/order-store";

export default function VaPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const markOrderPaid = useOrderStore((state) => state.markOrderPaid);
  const clearCheckout = useOrderStore((state) => state.clearCheckout);
  const [isConfirming, setIsConfirming] = useState(false);

  const orderId = searchParams.get("orderId") ?? "";
  const { response } = useCatalogRequest(orderId, fetchOrder);
  const order = response?.ok ? response.data : undefined;

  const copyVa = async () => {
    if (!order?.vaNumber) return;
    await navigator.clipboard.writeText(order.vaNumber);
    toast.success("Nomor VA berhasil disalin.");
  };

  const onPaid = async () => {
    if (!order || isConfirming) return;
    setIsConfirming(true);
    const result = await markOrderPaid(order.id);
    if (!result.ok) {
      setIsConfirming(false);
      toast.error(result.message ?? "Pembayaran belum bisa dikonfirmasi.");
      return;
    }
    clearCheckout();
    router.push(`/payment/success?orderId=${encodeURIComponent(order.id)}`);
  };

  if (!response && orderId) {
    return (
      <div className={cn(styles.shell, "grid min-h-[55vh] place-items-center px-5 py-12 -mt-6")}>
        <p className="text-sm text-(--home-muted)">Memuat instruksi pembayaran...</p>
      </div>
    );
  }

  if (!order || !["pending_payment", "menunggu_pembayaran"].includes(order.status)) {
    return (
      <div className={cn(styles.shell, "grid min-h-[55vh] place-items-center px-5 py-12 -mt-6")}>
        <div className={cn(styles.thankCard, "w-full max-w-md p-8 text-center")}>
          <h1 className="text-lg font-semibold text-(--home-ink)">Nomor VA Tidak Tersedia</h1>
          <p className="mt-2 text-sm text-(--home-muted)">
            Pesanan tidak ditemukan atau sudah diselesaikan pembayarannya.
          </p>
          <div className="mt-6">
            <Link href="/catalog" className={styles.primaryCta}>
              Kembali ke Etalase
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const summaryItems: CheckoutSummaryItem[] = order.items.map((item, index) => ({
    id: item.bookId || String(index),
    title: item.judul ?? "Buku LPPM",
    subtitle: item.penulis,
    coverUrl: item.coverUrl,
    qty: item.qty,
    lineTotal: item.hargaSnapshot * item.qty,
  }));

  const shippingFee = order.shippingFee ?? 0;
  const adminFee = order.adminFee ?? order.biayaLayanan ?? 0;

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
      items={summaryItems}
      rows={[
        { label: "Subtotal", value: formatRupiah(order.subtotal) },
        ...(shippingFee > 0 ? [{ label: "Pengiriman", value: formatRupiah(shippingFee) }] : []),
        { label: "Biaya Admin & Layanan", value: formatRupiah(adminFee) },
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
              <AlertDialogAction onClick={() => void onPaid()}>Ya, Sudah Bayar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </CheckoutShell>
  );
}
