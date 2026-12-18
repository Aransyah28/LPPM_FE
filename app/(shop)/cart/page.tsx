"use client";

import { useRef } from "react";
import { ArrowRight, LoaderCircle, Minus, Plus, X } from "lucide-react";
import Link from "next/link";

import { BookCover } from "@/components/shared/book-cover";
import { Checkbox } from "@/components/ui/checkbox";
import { useCartPage } from "@/hooks/shop/use-cart-page";
import { formatRupiah } from "@/lib/format";
import { CART_BATCH_SIZE, getCartRowMeta } from "@/lib/shop/cart";
import { cn } from "@/lib/utils";
import { MAX_ORDER_ITEM_QUANTITY } from "@/stores/cart-store";
import styles from "./cart.module.css";

export default function CartPage() {
  const loadMoreTarget = useRef<HTMLDivElement>(null);
  const cart = useCartPage(loadMoreTarget);

  if (cart.rows.length === 0) {
    return (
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
    );
  }

  return (
    <section aria-label="Daftar item keranjang">
      <div className={styles.summaryGrid}>
        <section aria-labelledby="informasi-belanja" className={styles.summaryCard}>
          <h2 id="informasi-belanja" className={styles.summaryTitle}>Informasi Belanja</h2>
          <dl className="flex flex-wrap justify-between gap-2 text-sm" aria-live="polite">
            <dt className="font-medium">Buku dipilih</dt>
            <dd className="tabular-nums">{cart.totalItems} buku</dd>
          </dl>
          <p className="mt-3 text-sm leading-relaxed text-(--home-muted)">
            Centang buku yang ingin dibeli. Ongkos kirim dan pembayaran ditampilkan saat checkout.
          </p>
        </section>

        <section aria-labelledby="ringkasan-keranjang" className={styles.summaryCard}>
          <h2 id="ringkasan-keranjang" className={styles.summaryTitle}>Ringkasan Belanja</h2>
          <dl className={styles.totalRow} aria-live="polite">
            <dt>Subtotal</dt>
            <dd className="font-semibold tabular-nums">{formatRupiah(cart.subtotal)}</dd>
          </dl>
          {cart.selectedItems.length > 0 ? (
            <Link
              href="/checkout"
              className={styles.checkoutButton}
              onClick={cart.handlePrepareCheckout}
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
            checked={cart.allSelected || (cart.selectedItems.length > 0 ? "indeterminate" : false)}
            disabled={!cart.availableIds.length}
            onCheckedChange={cart.handleToggleAll}
            className={styles.checkbox}
          />
          <span>Pilih semua buku</span>
        </div>
        <p className="text-sm text-(--home-muted)" aria-live="polite">
          {Math.min(cart.visibleCount, cart.rows.length)} dari {cart.rows.length} produk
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
            {cart.rows.slice(0, cart.visibleCount).map(({ book, item, title, href, unitPrice, lineSubtotal }) => {
              const meta = getCartRowMeta(book, cart.hasCatalogResponse);

              return (
                <tr key={item.bookId} role="row">
                  <td className={styles.pickCell} role="cell">
                    <Checkbox
                      aria-label={`Pilih ${title}`}
                      checked={Boolean(book) && cart.selectedIds.has(item.bookId)}
                      disabled={!book}
                      onCheckedChange={(checked) => cart.setBookSelected(item.bookId, checked)}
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
                    {formatRupiah(unitPrice)}
                  </td>
                  <td className={styles.quantityCell} role="cell">
                    <div className={styles.qtyStepper}>
                      <button
                        type="button"
                        onClick={() => cart.handleDecreaseQty(item.bookId)}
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
                        onClick={() => cart.handleIncreaseQty(item.bookId)}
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
                    {formatRupiah(lineSubtotal)}
                  </td>
                  <td className={styles.deleteCell} role="cell">
                    <button
                      type="button"
                      onClick={() => cart.handleRemoveItem(item.bookId)}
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

      {cart.hasMore && (
        <div ref={loadMoreTarget} className="mt-4 flex justify-center">
          <button type="button" onClick={cart.loadMore} disabled={cart.isLoadingMore} className={cn(styles.actionButton, styles.actionButtonMuted)}>
            {cart.isLoadingMore ? (
              <span role="status" className="flex items-center gap-2">
                <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" /> Memuat buku…
              </span>
            ) : (
              `Tampilkan ${Math.min(CART_BATCH_SIZE, cart.rows.length - cart.visibleCount)} buku lagi`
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
          onClick={cart.handleClearCart}
          className={cn(styles.actionButton, styles.actionButtonMuted)}
        >
          Kosongkan Keranjang
        </button>
      </div>
    </section>
  );
}
