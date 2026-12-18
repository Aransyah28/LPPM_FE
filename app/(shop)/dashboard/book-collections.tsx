import { Tabs } from "@base-ui/react/tabs";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

import { BookCover } from "@/components/shared/book-cover";
import { ProductCard } from "@/components/shop/catalog/product-card";
import { BookGridSkeleton, StoreLoading } from "@/components/shop/layout/store-loading";
import { StoreState, stateSecondaryAction } from "@/components/shop/layout/store-state";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { BookCollections } from "@/lib/shop/catalog";
import { getBookDiscount } from "@/lib/shop/discounts";
import { formatRupiah } from "@/lib/format";
import type { Book } from "@/lib/types";
import { cn } from "@/lib/utils";
import styles from "./home.module.css";

const tabs = [
  { key: "bestsellers", label: "Terlaris", empty: "Belum ada buku terlaris", description: "Daftar ini akan muncul setelah ada penjualan buku." },
  { key: "promotions", label: "Promo", empty: "Belum ada promo aktif", description: "Buku dengan diskon yang sedang berlaku akan muncul di sini." },
  { key: "latest", label: "Terbaru", empty: "Belum ada terbitan baru", description: "Buku yang baru dipublikasikan akan muncul di sini." },
] as const;
const collectionGrid = "grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-4 lg:gap-7";

export function BookCollectionsLoading() {
  return (
    <StoreLoading label="Memuat koleksi buku">
      <div className="mb-8 flex justify-center gap-2.5 sm:mb-10 sm:gap-3">
        {tabs.map(({ key }) => <Skeleton key={key} className="h-11 w-20 rounded-full sm:w-24" />)}
      </div>
      <BookGridSkeleton count={8} className={collectionGrid} publication />
    </StoreLoading>
  );
}

function bookHref(book: Book) {
  return `/catalog/${encodeURIComponent(book.slug || book.id)}`;
}

function BookList({ title, books, empty }: { title: string; books: Book[]; empty: string }) {
  return (
    <section aria-label={title}>
      <h2 className="border-b border-(--home-line) pb-3 text-xl font-semibold tracking-tight">{title}</h2>
      {books.length > 0 ? (
        <ul className="divide-y divide-(--home-line)">
          {books.slice(0, 4).map((book) => {
            const discount = getBookDiscount(book);
            return (
              <li key={book.id}>
                <Link href={bookHref(book)} className="group grid min-h-28 grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-4 rounded-sm py-3 focus-visible:outline-2 focus-visible:outline-(--home-accent)">
                  <div className="relative aspect-[4/5] overflow-hidden bg-(--home-mat)">
                    <BookCover src={book.coverUrl || book.gambarProduk?.[0] || ""} alt="" fill sizes="84px" className="object-cover" />
                  </div>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-semibold leading-snug group-hover:underline">{book.judul}</span>
                    <span className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm font-semibold text-(--home-accent)">
                      {formatRupiah(book.harga)}
                      {discount && (
                        <span className="text-xs font-normal text-(--home-muted) line-through">{formatRupiah(discount.originalPrice)}</span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-5 text-sm text-(--home-muted)">{empty}</p>
      )}
    </section>
  );
}

export function BookCollectionsSection({ collections }: { collections: BookCollections }) {
  const [activeTab, setActiveTab] = useState<keyof BookCollections>("latest");
  const latestTab = useRef<HTMLElement>(null);
  const hasLatest = collections.latest.length > 0;
  const hasPromotions = collections.promotions.length > 0;
  const hasBestsellers = collections.bestsellers.length > 0;

  // A completely empty catalog only needs one message, above the footer.
  if (!hasLatest && !hasPromotions && !hasBestsellers) {
    return (
      <StoreState
        kind="empty"
        title="Belum ada buku di etalase"
        description="Terbitan dari LPPM UPNVJ akan muncul di sini setelah dipublikasikan."
      />
    );
  }

  return (
    <>
      <Tabs.Root
        value={activeTab}
        onValueChange={(value) => {
          const tab = tabs.find(({ key }) => key === value);
          if (tab) setActiveTab(tab.key);
        }}
      >
        <Tabs.List aria-label="Koleksi buku" className="mb-8 flex flex-wrap justify-center gap-2.5 sm:mb-10 sm:gap-3">
          {tabs.map((tab) => (
            <Tabs.Tab key={tab.key} value={tab.key} className={styles.collectionTab} ref={tab.key === "latest" ? latestTab : undefined}>
              {tab.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {tabs.map((tab) => (
          <Tabs.Panel key={tab.key} value={tab.key} className="rounded-sm focus-visible:outline-2 focus-visible:outline-(--home-accent)">
            {collections[tab.key].length > 0 ? (
              <div className={collectionGrid}>
                {collections[tab.key].map((book) => (
                  <ProductCard key={book.id} book={book} className={theme.publicationCard} />
                ))}
              </div>
            ) : (
              <StoreState kind="empty" title={tab.empty} description={tab.description}>
                {tab.key !== "latest" && hasLatest && (
                  <Button
                    variant="outline"
                    className={stateSecondaryAction}
                    onClick={() => {
                      setActiveTab("latest");
                      // Move focus before the action's inactive panel is removed.
                      latestTab.current?.focus();
                    }}
                  >
                    Lihat Buku Terbaru <ArrowRight aria-hidden="true" />
                  </Button>
                )}
              </StoreState>
            )}
          </Tabs.Panel>
        ))}
      </Tabs.Root>

      <div className="mt-9 flex justify-center sm:mt-12">
        <Link href="/catalog" className="inline-flex min-h-11 items-center gap-3 rounded-full border border-(--home-line) px-5 py-2 text-sm font-semibold text-(--home-accent) hover:border-current hover:underline">
          Lihat Katalog Lengkap
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {(hasPromotions || hasBestsellers) && (
        <div className={cn(
          "mt-14 grid gap-9 border-t border-(--home-line) pt-12 sm:grid-cols-2 md:mt-20 lg:gap-8",
          hasPromotions && "lg:grid-cols-[1fr_1fr_1.05fr]",
        )}>
          <BookList title="Promo Buku" books={collections.promotions} empty={tabs[1].empty} />
          <BookList title="Buku Terlaris" books={collections.bestsellers} empty={tabs[0].empty} />
          {hasPromotions && (
            <Link
              href="#koleksi-buku"
              onClick={() => setActiveTab("promotions")}
              className="mx-auto block w-full max-w-sm self-start focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--home-accent) sm:col-span-2 lg:col-span-1"
            >
              <Image
                src="/images/home/promo-buku-pilihan.webp"
                alt="Buku Pilihan, Diskon 40%. Penawaran terbatas. Beli sekarang."
                width={1064}
                height={1478}
                className="h-auto w-full"
              />
            </Link>
          )}
        </div>
      )}
    </>
  );
}
