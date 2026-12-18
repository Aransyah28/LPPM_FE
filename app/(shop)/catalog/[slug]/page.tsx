"use client";

import { Tabs } from "@base-ui/react/tabs";
import { ArrowRight, FileText, RotateCw, Share, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { BackNavLink } from "@/components/shared/back-nav-link";
import { ProductCard } from "@/components/shop/catalog/product-card";
import { ShopFooter } from "@/components/shop/layout/shop-footer";
import { BookGridSkeleton, StoreLoading } from "@/components/shop/layout/store-loading";
import { StoreState, StoreStatePage, statePrimaryAction, stateSecondaryLink } from "@/components/shop/layout/store-state";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { getAuthToken } from "@/lib/api";
import { fetchPublishedBook, fetchPublishedBooks, getBookPreview } from "@/lib/shop/catalog";
import { getBookDiscount } from "@/lib/shop/discounts";
import { formatAuthors, formatDimensionValue, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore } from "@/stores/cart-store";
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
  const router = useRouter();
  const { response, retry } = useCatalogRequest(identifier, fetchPublishedBook, { refreshOnFocus: true });
  const { response: recommendationResponse, retry: retryRecommendations } = useCatalogRequest(7, fetchPublishedBooks);
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const addItem = useCartStore((state) => state.addItem);

  if (!response) {
    return <BookDetailsLoading />;
  }
  if (response.status === 404) notFound();
  if (!response.ok || !response.data) {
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

  const book = response.data;
  const discount = getBookDiscount(book);
  const preview = getBookPreview(book);
  const bookImages = book.gambarProduk?.length ? book.gambarProduk : [book.coverUrl].filter(Boolean);
  const hasSynopsis = Boolean(book.deskripsi?.trim());
  const recommendations = recommendationResponse?.data?.filter((item) => item.id !== book.id) ?? [];
  const featuredDiscount = recommendations.find((item) => getBookDiscount(item));
  const recommendedBooks = featuredDiscount
    ? [featuredDiscount, ...recommendations.filter((item) => item.id !== featuredDiscount.id)].slice(0, 6)
    : recommendations.slice(0, 6);

  const details = [
    { label: "ISBN", value: book.isbn },
    { label: "Tahun Terbit", value: book.tahunTerbit },
    { label: "Berat (kg)", value: formatDimensionValue(book.berat) },
    { label: "Panjang (cm)", value: formatDimensionValue(book.panjang) },
    { label: "Lebar (cm)", value: formatDimensionValue(book.lebar) },
    { label: "Tinggi (cm)", value: formatDimensionValue(book.tinggi) },
    { label: "Kata Kunci", value: book.kataKunci?.join(", ") },
  ].filter(({ value }) => value);

  async function onAddToCart() {
    if (!currentUserId || !getAuthToken()) {
      toast.info("Silakan masuk terlebih dahulu untuk menambahkan buku ke keranjang.");
      router.push("/login");
      return;
    }
    const result = await addItem(book);
    if (result.ok) toast.success(result.message);
    else toast.error(result.message);
  }

  async function onShare() {
    try {
      if (navigator.share) {
        await navigator.share({ title: book.judul, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Tautan disalin.");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        toast.error("Tautan gagal dibagikan.");
      }
    }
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
            </div>
          </div>
        </section>

        {(hasSynopsis || details.length > 0) && (
          // Reset the tab only if a live refresh adds or removes an entire panel.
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
          <h2 id="rekomendasi-buku" className="mb-7 text-center text-2xl font-semibold tracking-tight sm:text-3xl">
            Rekomendasi <span className="text-(--home-accent)">Buku Lainnya</span>
          </h2>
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
              {recommendedBooks.map((item) => <ProductCard key={item.id} book={item} className={styles.recommendation} />)}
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
