import { formatAuthors } from "@/lib/format";
import type { Book, CartItem, Order } from "@/lib/types";

export const CHECKOUT_PAYMENT_METHOD = "BNI_VA";

// Temporary carrier until the shipping policy is finalized.
export const CHECKOUT_COURIER = "J&T Express Indonesia";

export const SHIPPING_FEE = 25000;
export const ADMIN_FEE = 15000;

export interface CheckoutSummaryLineItem {
  id: string;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  qty: number;
  lineTotal: number;
}

export function mergeBookLookup(cachedBooks: Book[], liveBooks: Book[] | undefined): Map<string, Book> {
  const map = new Map(cachedBooks.map((book) => [book.id, book]));
  for (const book of liveBooks ?? []) {
    map.set(book.id, book);
  }
  return map;
}

export function buildCheckoutSummaryFromCart(
  items: CartItem[],
  booksById: Map<string, Book>,
): { summaryItems: CheckoutSummaryLineItem[]; subtotal: number; totalItems: number; totalPrice: number } {
  const summaryItems: CheckoutSummaryLineItem[] = items.map((item) => {
    const book = booksById.get(item.bookId);
    const unitPrice = book?.harga ?? item.hargaSnapshot;
    return {
      id: item.bookId,
      title: book?.judul ?? item.judul ?? "Buku LPPM",
      subtitle: book
        ? book.kategori || formatAuthors(book.daftarPenulis, book.penulis)
        : undefined,
      coverUrl: book?.coverUrl || item.coverUrl || book?.gambarProduk?.[0] || "",
      qty: item.qty,
      lineTotal: unitPrice * item.qty,
    };
  });

  const subtotal = summaryItems.reduce((total, item) => total + item.lineTotal, 0);
  const totalItems = items.reduce((acc, item) => acc + item.qty, 0);
  const totalPrice = subtotal + SHIPPING_FEE + ADMIN_FEE;

  return { summaryItems, subtotal, totalItems, totalPrice };
}

export function buildCheckoutSummaryFromOrder(order: Order): {
  summaryItems: CheckoutSummaryLineItem[];
  shippingFee: number;
  adminFee: number;
  recipientName: string;
} {
  const summaryItems: CheckoutSummaryLineItem[] = order.items.map((item, index) => ({
    id: item.bookId || String(index),
    title: item.judul ?? "Buku LPPM",
    subtitle: item.penulis,
    coverUrl: item.coverUrl,
    qty: item.qty,
    lineTotal: item.hargaSnapshot * item.qty,
  }));

  const shippingFee = order.shippingFee ?? 0;
  const adminFee = order.adminFee ?? order.biayaLayanan ?? 0;
  const recipientName = order.address?.namaPenerima || order.customerName || "Pelanggan";

  return { summaryItems, shippingFee, adminFee, recipientName };
}
