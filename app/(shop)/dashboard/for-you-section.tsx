"use client";

import { Sparkles } from "lucide-react";

import { ProductCard } from "@/components/shop/catalog/product-card";
import { BookGridSkeleton, StoreLoading } from "@/components/shop/layout/store-loading";
import { StoreState, statePrimaryAction } from "@/components/shop/layout/store-state";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Button } from "@/components/ui/button";
import { useSessionRecommendations } from "@/hooks/shop/use-session-recommendations";

const forYouGrid = "grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-4 lg:gap-7";

/**
 * Session-driven home section. It reacts to searches, views, cart adds,
 * saves and dismissals from any page; cold starts fall back to popular books.
 */
export function ForYouSection() {
  const { results, status, events, retry } = useSessionRecommendations({ limit: 8 });
  const isInitialLoading = (status === "idle" || status === "loading") && results.length === 0;

  return (
    <section className="mt-14 md:mt-20" aria-labelledby="rekomendasi-untukmu">
      <div className="mx-auto mb-7 max-w-xl text-center sm:mb-9">
        <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-(--home-accent)">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Personal
        </p>
        <h2
          id="rekomendasi-untukmu"
          className="scroll-mt-28 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl md:scroll-mt-32"
        >
          Rekomendasi <span className="text-(--home-accent)">untukmu</span>
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-(--home-muted) sm:text-base">
          {events > 0
            ? "Dipilih dari pencarian dan buku yang baru kamu lihat, simpan, atau masukkan ke keranjang."
            : "Mulai cari buku atau buka detailnya — rekomendasi di sini akan menyesuaikan diri. Sementara ini, buku populer pilihan kami."}
        </p>
      </div>

      {isInitialLoading ? (
        <StoreLoading label="Memuat rekomendasi untukmu">
          <BookGridSkeleton count={8} className={forYouGrid} publication />
        </StoreLoading>
      ) : status === "error" && results.length === 0 ? (
        <StoreState
          kind="error"
          title="Rekomendasi belum bisa dimuat"
          description="Coba muat ulang rekomendasi atau jelajahi koleksi buku di bawah."
        >
          <Button className={statePrimaryAction} onClick={retry}>
            Coba lagi
          </Button>
        </StoreState>
      ) : results.length > 0 ? (
        <div className={forYouGrid}>
          {results.map((item) => (
            <ProductCard
              key={item.id}
              book={item}
              reason={item.recommendation.reason}
              className={theme.publicationCard}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
