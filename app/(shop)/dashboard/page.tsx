"use client";

import { BookOpenText, FileText, LibraryBig, RotateCw } from "lucide-react";
import Link from "next/link";

import { ShopFooter } from "@/components/shop/layout/shop-footer";
import { StoreState, statePrimaryAction, stateSecondaryLink } from "@/components/shop/layout/store-state";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Button } from "@/components/ui/button";
import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { fetchBookCollections } from "@/lib/shop/catalog";
import { cn } from "@/lib/utils";
import { BookCollectionsLoading, BookCollectionsSection } from "./book-collections";
import { ForYouSection } from "./for-you-section";
import { HomeHero } from "./home-hero";
import styles from "./home.module.css";

const disciplines = [
  {
    title: "Jurnal Ilmiah",
    description: "Publikasi telaah sejawat yang mencakup ilmu kesehatan, teknik, dan ilmu sosial.",
    icon: LibraryBig,
    tone: styles.journals,
  },
  {
    title: "Buku Ajar",
    description: "Ditulis oleh para ahli dosen.",
    icon: BookOpenText,
    tone: styles.textbooks,
  },
  {
    title: "Laporan Riset",
    description: "Temuan tahunan dan studi kasus.",
    icon: FileText,
    tone: styles.reports,
  },
];

export default function DashboardPage() {
  const { response, retry } = useCatalogRequest(null, fetchBookCollections);

  return (
    <div className={cn(theme.storeTheme, "-mt-6")}>
      <div className={cn(theme.homeGutter, "pt-5 sm:pt-6")}>
        <HomeHero />
      </div>

      <div className={cn(theme.homeGutter, "pb-16 pt-10 md:pb-24 md:pt-12")}>
        <section aria-labelledby="disiplin-pilihan">
          <h2 id="disiplin-pilihan" className="mb-5 text-center text-xl font-semibold tracking-tight sm:text-2xl">
            Disiplin Pilihan
          </h2>
          <div className="mx-auto grid max-w-[980px] gap-3 sm:grid-cols-3 sm:gap-5 lg:gap-7">
            {disciplines.map(({ title, description, icon: Icon, tone }) => (
              <article key={title} className={cn(tone, "flex gap-4 p-5 sm:min-h-44 sm:flex-col sm:p-6 lg:min-h-52 lg:gap-5 lg:p-8")}>
                <Icon className="size-8 shrink-0 lg:size-10" strokeWidth={1.5} aria-hidden="true" />
                <div>
                  <h3 className="font-semibold tracking-tight lg:text-lg">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-(--home-muted)">{description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <ForYouSection />

        <section className="mt-14 md:mt-20" aria-labelledby="koleksi-buku">
          <div className="mx-auto mb-7 max-w-xl text-center sm:mb-9">
            <h2 id="koleksi-buku" tabIndex={-1} className="scroll-mt-28 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl md:scroll-mt-32">
              Koleksi <span className="text-(--home-accent)">Buku</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-(--home-muted) sm:text-base">
              Jelajahi buku terlaris, promo, dan terbitan terbaru LPPM UPNVJ.
            </p>
          </div>

          {!response ? (
            <BookCollectionsLoading />
          ) : !response.ok || !response.data ? (
            <StoreState
              kind="error"
              title="Koleksi buku gagal dimuat"
              description="Coba muat ulang koleksi atau buka katalog untuk mencari buku."
            >
              <Button className={statePrimaryAction} onClick={retry}>
                <RotateCw aria-hidden="true" /> Coba lagi
              </Button>
              <Link href="/catalog" className={stateSecondaryLink}>Lihat Katalog</Link>
            </StoreState>
          ) : (
            <BookCollectionsSection collections={response.data} />
          )}
        </section>
      </div>

      <ShopFooter contentClassName={theme.homeGutter} />
    </div>
  );
}
