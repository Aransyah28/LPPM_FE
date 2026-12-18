"use client";

import { ArrowRight, LoaderCircle, Minus, Plus, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { BookCover } from "@/components/shared/book-cover";
import { Checkbox } from "@/components/ui/checkbox";
import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { fetchPublishedBooks } from "@/lib/shop/catalog";
import { formatAuthors, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { MAX_ORDER_ITEM_QUANTITY, useCartStore } from "@/stores/cart-store";
import { useCatalogStore } from "@/stores/catalog-store";
import styles from "./cart.module.css";

const CART_BATCH_SIZE = 10;

export default function CartPage() {
  const { response } = useCatalogRequest(null, fetchPublishedBooks);
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const cachedBooks = useCatalogStore((state) => state.books);
  const items = useCartStore((state) => state.items);
  const syncCart = useCartStore((state) => state.syncCart);
  const increaseQty = useCartStore((state) => state.increaseQty);
  const decreaseQty = useCartStore((state) => state.decreaseQty);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const selectedBookIds = useCartStore((state) => state.selectedBookIds);
  const setBookSelected = useCartStore((state) => state.setBookSelected);
  const setSelectedBookIds = useCartStore((state) => state.setSelectedBookIds);
  const [visibleCount, setVisibleCount] = useState(CART_BATCH_SIZE);
  const [isLoadingMore, startLoadingMore] = useTransition();
  const loadMoreTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentUserId) {
      void syncCart(currentUserId);
    }
  }, [currentUserId, syncCart]);

  const booksById = useMemo(() => {
    const books = response?.ok && response.data ? response.data : cachedBooks;
    return new Map(books.map((book) => [book.id, book]));
  }, [cachedBooks, response]);

  const rows = items.map((item) => ({ book: booksById.get(item.bookId), item }));
  const availableIds = rows.flatMap(({ book, item }) => book ? [item.bookId] : []);
  const selectedIds = new Set(selectedBookIds);
  const selectedItems = items.filter(({ bookId }) => selectedIds.has(bookId) && booksById.has(bookId));
  const allSelected = availableIds.length > 0 && selectedItems.length === availableIds.length;
  const totalItems = selectedItems.reduce((acc, item) => acc + item.qty, 0);
  const subtotal = selectedItems.reduce(
    (acc, item) => acc + (booksById.get(item.bookId)?.harga ?? item.hargaSnapshot) * item.qty,
    0,
  );
  const hasMore = visibleCount < rows.length;
  const loadMore = useCallback(() => {
    if (!hasMore || isLoadingMore) return;
    // Grow the rendered range so the earlier rows stay mounted.
    startLoadingMore(() => setVisibleCount(visibleCount + CART_BATCH_SIZE));
  }, [hasMore, isLoadingMore, visibleCount]);

  useEffect(() => {
    const target = loadMoreTarget.current;
    if (!target || !hasMore || isLoadingMore || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) loadMore();
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, loadMore]);

  return (
    <>
        {rows.length === 0 ? (
          <section aria-label="Status keranjang" className="mx-auto max-w-lg py-10 text-center">
            <p className="text-lg font-medium text-(--home-ink) sm:text-xl">
              Keranjang Anda saat ini masih kosong.
            </p>
            <div className="mt-6">
              <Link href="/catalog" className={styles.emptyAction}>
                Lanjut Belanja
              </Link>
            </div>
          </section>
        ) : (
          <section aria-label="Daftar item keranjang">
            <div className={styles.summaryGrid}>
              <section aria-labelledby="informasi-belanja" className={styles.summaryCard}>
                <h2 id="informasi-belanja" className={styles.summaryTitle}>Informasi Belanja</h2>
                <dl className="flex flex-wrap justify-between gap-2 text-sm" aria-live="polite">
                  <dt className="font-medium">Buku dipilih</dt>
                  <dd className="tabular-nums">{totalItems} buku</dd>
                </dl>
                <p className="mt-3 text-sm leading-relaxed text-(--home-muted)">
                  Centang buku yang ingin dibeli. Ongkos kirim dan pembayaran ditampilkan saat checkout.
                </p>
              </section>

              <section aria-labelledby="ringkasan-keranjang" className={styles.summaryCard}>
                <h2 id="ringkasan-keranjang" className={styles.summaryTitle}>Ringkasan Belanja</h2>
                <dl className={styles.totalRow} aria-live="polite">
                  <dt>Subtotal</dt>
                  <dd className="font-semibold tabular-nums">{formatRupiah(subtotal)}</dd>
                </dl>
                {selectedItems.length > 0 ? (
                  <Link
                    href="/checkout"
                    className={styles.checkoutButton}
                    onClick={() => setSelectedBookIds(selectedItems.map(({ bookId }) => bookId))}
                  >
                    Lanjut Checkout <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <button type="button" disabled className={styles.checkoutButton}>Lanjut Checkout</button>
                )}
              </section>
            </div>

            <div className="mb-3 mt-7 flex flex-wrap items-center justify-between gap-3 sm:mt-10">
              <div className="flex items-center gap-2.5 text-sm">
                <Checkbox
                  aria-label="Pilih semua buku"
                  checked={allSelected || (selectedItems.length > 0 ? "indeterminate" : false)}
                  disabled={!availableIds.length}
                  onCheckedChange={() => setSelectedBookIds(allSelected ? [] : availableIds)}
                  className={styles.checkbox}
                />
                <span>Pilih semua buku</span>
              </div>
              <p className="text-sm text-(--home-muted)" aria-live="polite">
                {Math.min(visibleCount, rows.length)} dari {rows.length} produk
              </p>
            </div>

            <div className={styles.tableWrap}>
              <table className={styles.cartTable} aria-label="Buku di keranjang" role="table">
                <thead>
                  <tr>
                    <th scope="col">Pilih</th>
                    <th scope="col">Gambar</th>
                    <th scope="col">Produk</th>
                    <th scope="col">Harga</th>
                    <th scope="col">Jumlah</th>
                    <th scope="col">Subtotal</th>
                    <th scope="col">Hapus</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, visibleCount).map(({ book, item }) => {
                    const title = book?.judul ?? item.judul ?? "Buku LPPM";
                    const href = book ? `/catalog/${encodeURIComponent(book.slug || book.id)}` : null;
                    const meta = book
                      ? book.kategori || formatAuthors(book.daftarPenulis, book.penulis)
                      : !response ? "Memuat informasi bukuâ€¦" : "Buku tidak tersedia untuk dibeli";

                    return (
                      <tr key={item.bookId} role="row">
                        <td className={styles.pickCell} role="cell">
                          <Checkbox
                            aria-label={`Pilih ${title}`}
                            checked={Boolean(book) && selectedIds.has(item.bookId)}
                            disabled={!book}
                            onCheckedChange={(checked) => setBookSelected(item.bookId, checked)}
                            className={styles.checkbox}
                          />
                        </td>
                        <td className={styles.coverCell} role="cell">
                          {book && href ? (
                            <Link href={href} className={styles.thumbnailLink} aria-label={title}>
                              <BookCover src={book.coverUrl || book.gambarProduk?.[0] || ""} alt="" fill sizes="110px" className="object-cover" />
                            </Link>
                          ) : (
                            <div className={styles.thumbnailLink}>
                              {item.coverUrl ? <BookCover src={item.coverUrl} alt="" fill sizes="110px" className="object-cover" /> : <BookCover src="" alt="" />}
                            </div>
                          )}
                        </td>
                        <td className={styles.productCell} role="cell">
                          {href ? <Link href={href} className={styles.productTitle}>{title}</Link> : <span className={styles.productTitle}>{title}</span>}
                          {meta ? <p className={styles.productMeta}>{meta}</p> : null}
                        </td>
                        <td className={cn(styles.moneyCell, styles.priceCell)} role="cell">
                          {formatRupiah(book?.harga ?? item.hargaSnapshot)}
                        </td>
                        <td className={styles.quantityCell} role="cell">
                          <div className={styles.qtyStepper}>
                            <button
                              type="button"
                              onClick={() => void decreaseQty(item.bookId).then((res) => { if (!res.ok) toast.error(res.message); })}
                              aria-label={`Kurangi jumlah ${title}`}
                              className={styles.qtyButton}
                            >
                              <Minus className="size-3.5" aria-hidden="true" />
                            </button>
                            <span className={styles.qtyValue} aria-live="polite">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => void increaseQty(item.bookId).then((res) => { if (!res.ok) toast.error(res.message); })}
                              disabled={!book || item.qty >= MAX_ORDER_ITEM_QUANTITY}
                              aria-label={`Tambah jumlah ${title}`}
                              className={styles.qtyButton}
                            >
                              <Plus className="size-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                        <td className={cn(styles.moneyCell, styles.subtotalCell)} role="cell">
                          <span className={styles.mobileSubtotal}>Subtotal</span>
                          {formatRupiah((book?.harga ?? item.hargaSnapshot) * item.qty)}
                        </td>
                        <td className={styles.deleteCell} role="cell">
                          <button
                            type="button"
                            onClick={() => void removeItem(item.bookId).then((res) => { if (!res.ok) toast.error(res.message); })}
                            aria-label={`Hapus ${title} dari keranjang`}
                            className={styles.removeButton}
                          >
                            <X className="size-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {hasMore && (
              <div ref={loadMoreTarget} className="mt-4 flex justify-center">
                <button type="button" onClick={loadMore} disabled={isLoadingMore} className={cn(styles.actionButton, styles.actionButtonMuted)}>
                  {isLoadingMore ? (
                    <span role="status" className="flex items-center gap-2">
                      <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" /> Memuat bukuâ€¦
                    </span>
                  ) : (
                    `Tampilkan ${Math.min(CART_BATCH_SIZE, rows.length - visibleCount)} buku lagi`
                  )}
                </button>
              </div>
            )}

            <div className={styles.actionsRow}>
              <Link href="/catalog" className={styles.actionButton}>
                Lanjut Belanja
              </Link>
              <button
                type="button"
                onClick={() => void clearCart().then((res) => { if (!res.ok) toast.error(res.message); })}
                className={cn(styles.actionButton, styles.actionButtonMuted)}
              >
                Kosongkan Keranjang
              </button>
            </div>

          </section>
        )}
    </>
  );
}
