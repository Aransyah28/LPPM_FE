"use client";

import { Tabs } from "@base-ui/react/tabs";
import { ArrowRight, FileText, Heart, RotateCw, Share, ShoppingCart, ThumbsDown } from "lucide-react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";

import { BackNavLink } from "@/components/shared/back-nav-link";
import { ProductCard } from "@/components/shop/catalog/product-card";
import { ShopFooter } from "@/components/shop/layout/shop-footer";
import { BookGridSkeleton, StoreLoading } from "@/components/shop/layout/store-loading";
import { StoreState, StoreStatePage, statePrimaryAction, stateSecondaryLink } from "@/components/shop/layout/store-state";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Button, buttonVariants } from "@/components/ui/button";
import { useProductDetail } from "@/hooks/shop/use-product-detail";
import { formatAuthors, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import BookDetailsLoading from "./loading";
import { ProductGallery } from "./product-gallery";
import styles from "./product-detail.module.css";

const recommendationGrid = "grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-5 lg:grid-cols-3 2xl:grid-cols-6";

export default function BookDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  // Reset the gallery and request together when navigating between book details.
  return <BookDetails key={slug} identifier={slug} />;
}

function BookDetails({ identifier }: { identifier: string }) {
  const {
    response,
    retry,
    recommendationResponse,
    retryRecommendations,
    book,
    discount,
    preview,
    bookImages,
    hasSynopsis,
    details,
    recommendedBooks,
    feedback,
    onAddToCart,
    onShare,
  } = useProductDetail(identifier);

  if (!response) {
    return <BookDetailsLoading />;
  }
  if (response.status === 404) notFound();
  if (!response.ok || !book) {
    return (
      <StoreStatePage
        kind="error"
        title="Detail buku gagal dimuat"
        description="Coba muat ulang detail buku ini atau jelajahi buku lain di katalog."
      >
        <Button className={statePrimaryAction} onClick={retry}>
          <RotateCw aria-hidden="true" /> Coba lagi
        </Button>
        <Link href="/catalog" className={stateSecondaryLink}>Lihat Katalog</Link>
      </StoreStatePage>
    );
  }

  return (
    <div className={cn(theme.storeTheme, "-mt-6")}>
      <div className={cn(theme.homeGutter, "pb-16 pt-5 sm:pt-7 md:pb-24")}>
        <div className="mb-5 sm:mb-7">
          <BackNavLink href="/catalog" label="Kembali ke Katalog" className={styles.back} />
        </div>

        <section aria-labelledby="judul-buku" className={styles.productGrid}>
          <ProductGallery images={bookImages} title={book.judul} />

          <div className={styles.summary}>
            {book.kategori && (
              <p className="mb-2.5 text-sm font-medium text-(--home-accent)">{book.kategori}</p>
            )}
            <h1 id="judul-buku" className={styles.title}>{book.judul}</h1>
            <p className="mt-3 text-base leading-relaxed text-(--home-muted)">{formatAuthors(book.daftarPenulis, book.penulis)}</p>

            <div className={styles.purchase}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 tabular-nums">
                <span className="text-2xl font-semibold tracking-tight text-(--home-accent) sm:text-3xl">{formatRupiah(book.harga)}</span>
                {discount && (
                  <>
                    <s className="text-base text-(--home-muted)">{formatRupiah(discount.originalPrice)}</s>
                    <span className={styles.discount}>{discount.discountLabel}</span>
                  </>
                )}
              </div>
              <Button onClick={onAddToCart} size="lg" className={styles.addToCart}>
                <ShoppingCart /> Tambah ke Keranjang
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {preview && (
                <a
                  href={preview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "ghost", size: "lg", className: styles.secondaryAction })}
                  aria-label="Buka preview PDF di tab baru"
                >
                  <FileText /> Buka Preview PDF
                </a>
              )}
              <Button variant="ghost" size="lg" className={styles.secondaryAction} onClick={onShare}>
                <Share /> Bagikan
              </Button>
              <Button
                variant="ghost"
                size="lg"
                className={cn(styles.secondaryAction, feedback.liked && styles.feedbackActive)}
                onClick={feedback.toggleLike}
                disabled={!feedback.sessionReady || feedback.pending !== null}
                aria-pressed={feedback.liked}
              >
                <Heart className={cn(feedback.liked && "fill-current")} />
                {feedback.liked ? "Tersimpan" : "Simpan"}
              </Button>
              <Button
                variant="ghost"
                size="lg"
                className={cn(styles.secondaryAction, feedback.disliked && styles.feedbackActive)}
                onClick={feedback.toggleDislike}
                disabled={!feedback.sessionReady || feedback.pending !== null}
                aria-pressed={feedback.disliked}
              >
                <ThumbsDown className={cn(feedback.disliked && "fill-current")} />
                Tidak tertarik
              </Button>
            </div>
          </div>
        </section>

        {(hasSynopsis || details.length > 0) && (
          <Tabs.Root
            key={`${hasSynopsis}-${details.length > 0}`}
            defaultValue={hasSynopsis ? "sinopsis" : "detail"}
            className="mt-11 md:mt-16"
          >
            <Tabs.List aria-label="Informasi buku" className={styles.tabList}>
              {hasSynopsis && <Tabs.Tab value="sinopsis" className={styles.tab}>Sinopsis</Tabs.Tab>}
              {details.length > 0 && <Tabs.Tab value="detail" className={styles.tab}>Detail Produk</Tabs.Tab>}
            </Tabs.List>
            {hasSynopsis && (
              <Tabs.Panel value="sinopsis" className={styles.tabPanel}>
                <p className="max-w-[75ch] whitespace-pre-line leading-relaxed text-(--home-muted)">{book.deskripsi}</p>
              </Tabs.Panel>
            )}
            {details.length > 0 && (
              <Tabs.Panel value="detail" className={styles.tabPanel}>
                <dl className="max-w-3xl">
                  {details.map(({ label, value }) => (
                    <div key={label} className={styles.detailRow}>
                      <dt className="text-(--home-muted)">{label}</dt>
                      <dd className="font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>
              </Tabs.Panel>
            )}
          </Tabs.Root>
        )}

        <section aria-labelledby="rekomendasi-buku" className="mt-12 border-t border-(--home-line) pt-10 md:mt-16 md:pt-12">
          <h2 id="rekomendasi-buku" className="mb-2 text-center text-2xl font-semibold tracking-tight sm:text-3xl">
            Rekomendasi <span className="text-(--home-accent)">Buku Lainnya</span>
          </h2>
          <p className="mx-auto mb-7 max-w-xl text-center text-sm leading-relaxed text-(--home-muted) sm:mb-9">
            Dipilih dari kemiripan topik, judul, dan sinopsis dengan buku ini.
          </p>
          {!recommendationResponse ? (
            <StoreLoading label="Memuat rekomendasi buku">
              <BookGridSkeleton count={6} className={recommendationGrid} publication />
            </StoreLoading>
          ) : !recommendationResponse.ok ? (
            <StoreState
              kind="error"
              title="Rekomendasi belum bisa dimuat"
              description="Coba muat ulang rekomendasi atau buka katalog lengkap."
            >
              <Button className={statePrimaryAction} onClick={retryRecommendations}>Coba lagi</Button>
            </StoreState>
          ) : recommendedBooks.length === 0 ? (
            <StoreState kind="empty" title="Belum ada rekomendasi" description="Buku lain akan muncul di sini setelah tersedia di katalog." />
          ) : (
            <div className={recommendationGrid}>
              {recommendedBooks.map((item) => (
                <ProductCard
                  key={item.id}
                  book={item}
                  reason={item.recommendation.reason}
                  className={styles.recommendation}
                />
              ))}
            </div>
          )}
          <div className="mt-6 flex justify-center">
            <Link href="/catalog" className={stateSecondaryLink}>
              Lihat Katalog Lengkap <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
      <ShopFooter contentClassName={theme.homeGutter} />
    </div>
  );
}
