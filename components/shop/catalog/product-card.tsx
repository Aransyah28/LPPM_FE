"use client";

import { ShoppingCart, Sparkles } from "lucide-react";
import Link from "next/link";

import { BookCover } from "@/components/shared/book-cover";
import { BookTypeIcon } from "@/components/shop/catalog/book-type-icon";
import { useAddToCart } from "@/hooks/shop/use-add-to-cart";
import { formatAuthors, formatRupiah } from "@/lib/format";
import { getBookDiscount } from "@/lib/shop/discounts";
import type { Book } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ProductCard({
  book,
  className,
  reason,
}: {
  book: Book;
  className?: string;
  reason?: string;
}) {
  const addToCart = useAddToCart();
  const href = `/catalog/${encodeURIComponent(book.slug || book.id)}`;
  const discount = getBookDiscount(book);

  return (
    <article className={cn("flex h-full flex-col overflow-hidden rounded-xl border border-border bg-background shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.05),0px_4px_6px_-4px_rgba(0,0,0,0.05)]", className)}>
      <Link href={href} data-slot="product-cover" className="group relative block aspect-[3/4] overflow-hidden border-b border-border bg-muted/40 p-6">
        <div className="relative h-full w-full">
          <BookCover
            src={book.coverUrl || book.gambarProduk?.[0] || ""}
            alt={book.judul}
            fill
            sizes="(max-width: 640px) 90vw, (max-width: 1280px) 45vw, 25vw"
            className="object-cover shadow-md transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
        {discount && (
          <div data-slot="product-discount" className="absolute left-4 top-4 rounded-full bg-rose-600 px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
            {discount.discountLabel}
          </div>
        )}
      </Link>
      <div data-slot="product-body" className="flex flex-1 flex-col p-5">
        {book.kategori && (
          <span data-slot="product-category" className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-medium leading-none text-muted-foreground">
            <BookTypeIcon type={book.kategori} className="size-3.5 shrink-0" />
            {book.kategori}
          </span>
        )}
        <Link href={href} data-slot="product-title" className="line-clamp-2 min-h-12 text-base font-semibold leading-tight tracking-[-0.01em] text-foreground hover:underline hover:text-primary transition-colors">
          {book.judul}
        </Link>
        <p className="mb-2 mt-1 text-sm text-muted-foreground">{formatAuthors(book.daftarPenulis, book.penulis)}</p>
        {reason ? (
          <p
            data-slot="product-reason"
            className="mb-3 flex items-start gap-1.5 text-[11px] font-medium leading-snug text-muted-foreground"
          >
            <Sparkles className="mt-px size-3 shrink-0 text-primary" aria-hidden="true" />
            <span className="line-clamp-2">{reason}</span>
          </p>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p data-slot="product-price" className="text-sm font-bold text-foreground">{formatRupiah(book.harga)}</p>
            {discount && (
              <p className="text-xs text-muted-foreground line-through">
                {formatRupiah(discount.originalPrice)}
              </p>
            )}
          </div>
          <button
            type="button"
            data-slot="product-add"
            onClick={() => void addToCart(book)}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
            aria-label={`Tambah ${book.judul} ke keranjang`}
          >
            <ShoppingCart className="size-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
