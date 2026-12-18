"use client";

import { CreditCard } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { CheckoutPaymentMethod, CheckoutShell, CheckoutSummaryPanel, type CheckoutSummaryItem } from "@/components/shop/checkout-shell";
import styles from "@/components/shop/checkout.module.css";
import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { fetchPublishedBooks } from "@/lib/catalog";
import { formatAuthors, formatRupiah } from "@/lib/format";
import { useCartStore, useSelectedCartItems } from "@/stores/cart-store";
import { useCatalogStore } from "@/stores/catalog-store";
import { useOrderStore } from "@/stores/order-store";

const SHIPPING_FEE = 25000;
const ADMIN_FEE = 15000;

export default function PaymentPage() {
  const router = useRouter();
  const { response } = useCatalogRequest(null, fetchPublishedBooks);
  const cachedBooks = useCatalogStore((state) => state.books);
  const items = useSelectedCartItems();
  const consumeOrderedItems = useCartStore((state) => state.consumeOrderedItems);
  const checkoutAddress = useOrderStore((state) => state.checkoutAddress);
  const createPendingOrder = useOrderStore((state) => state.createPendingOrder);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const totalItems = items.reduce((acc, item) => acc + item.qty, 0);

  useEffect(() => {
    if (isSubmitting) return;
    if (!items.length) {
      router.replace("/cart");
    } else if (!checkoutAddress) {
      router.replace("/checkout");
    }
  }, [checkoutAddress, isSubmitting, items.length, router]);

  const booksById = useMemo(() => {
    const map = new Map(cachedBooks.map((book) => [book.id, book]));
    for (const book of response?.data ?? []) {
      map.set(book.id, book);
    }
    return map;
  }, [cachedBooks, response?.data]);

  const summaryItems: CheckoutSummaryItem[] = useMemo(
    () =>
      items.map((item) => {
        const book = booksById.get(item.bookId);
        const unitPrice = book?.harga ?? item.hargaSnapshot;
        return {
          id: item.bookId,
          title: book?.judul ?? item.judul ?? "Buku LPPM",
          subtitle: book ? book.kategori || formatAuthors(book.daftarPenulis, book.penulis) : undefined,
          coverUrl: book?.coverUrl || item.coverUrl || book?.gambarProduk?.[0] || "",
          qty: item.qty,
          lineTotal: unitPrice * item.qty,
        };
      }),
    [booksById, items]
  );

  const subtotal = summaryItems.reduce((acc, item) => acc + item.lineTotal, 0);
  const total = subtotal + SHIPPING_FEE + ADMIN_FEE;

  const onContinue = async () => {
    if (isSubmitting || !items.length) return;
    setIsSubmitting(true);
    const order = await createPendingOrder({ items });
    if (!order) {
      setIsSubmitting(false);
      toast.error("Pesanan gagal dibuat. Periksa data checkout.");
      return;
    }
    await consumeOrderedItems(order.items);
    router.push(`/payment/virtual-account?orderId=${encodeURIComponent(order.id)}`);
  };

  if (!checkoutAddress || (!items.length && !isSubmitting)) return null;

  const summaryPanel = (
    <CheckoutSummaryPanel
      items={summaryItems}
      rows={[
        { label: `Subtotal (${totalItems} item)`, value: formatRupiah(subtotal) },
        { label: "Pengiriman", value: formatRupiah(SHIPPING_FEE) },
        { label: "Biaya Admin", value: formatRupiah(ADMIN_FEE) },
      ]}
      totalLabel="Total"
      totalValue={formatRupiah(total)}
    />
  );

  return (
    <CheckoutShell summary={summaryPanel} summaryTotal={formatRupiah(total)}>
      <div className="space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--home-line) pb-4">
          <h1 className="text-2xl font-semibold tracking-tight text-(--home-ink)">
            Metode Pembayaran
          </h1>
          <Link
            href="/checkout"
            className="text-xs font-medium text-(--home-accent) underline underline-offset-4 hover:opacity-80"
          >
            Ubah Alamat Checkout
          </Link>
        </div>

        <CheckoutPaymentMethod />

        <button
          type="button"
          disabled={isSubmitting}
          onClick={onContinue}
          className={styles.primaryCta}
        >
          <CreditCard className="size-4" aria-hidden="true" />
          {isSubmitting ? "Membuat Nomor VA..." : "Buat Nomor VA"}
        </button>
      </div>
    </CheckoutShell>
  );
}
