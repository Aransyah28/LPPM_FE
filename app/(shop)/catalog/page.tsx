"use client";

import { useRef } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, RotateCw, Search, X } from "lucide-react";

import { ProductCard } from "@/components/shop/catalog/product-card";
import { ShopFooter } from "@/components/shop/layout/shop-footer";
import { BookGridSkeleton, StoreLoading } from "@/components/shop/layout/store-loading";
import { StorePageBanner } from "@/components/shop/layout/store-page-banner";
import { StoreState, statePrimaryAction, stateSecondaryAction } from "@/components/shop/layout/store-state";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Button } from "@/components/ui/button";
import { InputWithIcon } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCatalogPage } from "@/hooks/shop/use-catalog-page";
import { CATALOG_SORT_OPTIONS, type CatalogSortOption } from "@/lib/shop/catalog";
import { cn } from "@/lib/utils";
import styles from "./catalog.module.css";

export default function EtalasePage() {
  const searchInput = useRef<HTMLInputElement>(null);
  const resultsSection = useRef<HTMLElement>(null);
  const catalog = useCatalogPage({ searchInput, resultsSection });
  const { response } = catalog;

  return (
    <div className={cn(theme.storeTheme, "-mt-6")}>
      <StorePageBanner title="Etalase Buku" />

      <div className={cn(theme.homeGutter, styles.layout, "pb-16 pt-7 sm:pt-10 md:pb-24")}>
        <aside className={styles.sidebar} aria-labelledby="kategori-katalog">
          <h2 id="kategori-katalog" className="border-b border-(--home-line) pb-3 text-lg font-semibold tracking-tight">
            Kategori
          </h2>
          {!response ? (
            <div aria-hidden="true" className="space-y-2 py-3">
              {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-8 w-full motion-reduce:animate-none" />)}
            </div>
          ) : response.ok && (
            <ul className="pt-2">
              {catalog.categories.map(([name, count]) => (
                <li key={name === null ? "all" : `category:${name}`}>
                  <button
                    type="button"
                    onClick={() => catalog.handleCategoryChange(name)}
                    aria-pressed={catalog.selectedCategory === name}
                    className={styles.category}
                  >
                    <span className="min-w-0 text-left [overflow-wrap:anywhere]">{name ?? "Semua kategori"}</span>
                    <span className="shrink-0 text-xs tabular-nums">{count}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section ref={resultsSection} aria-labelledby="hasil-katalog" className="min-w-0 scroll-mt-24">
          <h2 id="hasil-katalog" className="sr-only">Hasil katalog</h2>
          <div className={styles.toolbar}>
            <div className={cn(styles.search, "relative")}>
              <InputWithIcon
                ref={searchInput}
                icon={Search}
                type="text"
                role="searchbox"
                enterKeyHint="search"
                value={catalog.search.value}
                onChange={catalog.search.onChange}
                onKeyDown={catalog.search.onKeyDown}
                aria-label="Cari judul, topik, penulis, atau ISBN"
                placeholder="Cari judul, topik, penulis, atau ISBN"
                className={cn(styles.control, "pl-9 pr-10")}
                iconClassName="text-(--home-muted)"
              />
              {catalog.search.value && (
                <button
                  type="button"
                  onClick={catalog.clearSearch}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-sm text-(--home-muted) hover:bg-(--home-hero) focus-visible:outline-2 focus-visible:outline-(--home-accent)"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <label className={styles.mobileCategory} htmlFor="kategori-ponsel">
              <span className="text-xs font-medium text-(--home-muted)">Kategori</span>
              <span className="relative block min-w-0">
                <select
                  id="kategori-ponsel"
                  className={cn(styles.control, styles.select, "appearance-none")}
                  value={catalog.selectedCategory ?? ""}
                  disabled={!response?.ok}
                  onChange={(event) => catalog.handleCategoryChange(event.target.value || null)}
                >
                  {catalog.categories.map(([name]) => (
                    <option key={name === null ? "all" : `category:${name}`} value={name ?? ""}>{name ?? "Semua kategori"}</option>
                  ))}
                </select>
                <ChevronDown className={styles.chevron} aria-hidden="true" />
              </span>
            </label>

            <label className={styles.sort} htmlFor="urutan-buku">
              <span className="text-xs font-medium text-(--home-muted)">Urutkan</span>
              <span className="relative block min-w-0">
                <select
                  id="urutan-buku"
                  value={catalog.sortBy}
                  onChange={(event) => catalog.handleSortChange(event.target.value as CatalogSortOption)}
                  className={cn(styles.control, styles.select, "appearance-none")}
                >
                  {CATALOG_SORT_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
                <ChevronDown className={styles.chevron} aria-hidden="true" />
              </span>
            </label>
          </div>

          {catalog.isSemanticSearch && !catalog.searchLoading && !catalog.searchError && (
            <p className="mb-5 text-sm leading-relaxed text-(--home-muted)" aria-live="polite">
              Hasil paling relevan secara semantik untuk{" "}
              <span className="font-semibold text-(--home-ink)">&ldquo;{catalog.appliedKeyword}&rdquo;</span>.
            </p>
          )}

          {!response ? (
            <StoreLoading label="Memuat katalog buku">
              <BookGridSkeleton count={6} className={styles.grid} publication />
            </StoreLoading>
          ) : !response.ok ? (
            <StoreState kind="error" title="Katalog gagal dimuat" description="Coba muat ulang untuk melihat koleksi buku LPPM Store.">
              <Button className={statePrimaryAction} onClick={catalog.retry}>
                <RotateCw aria-hidden="true" /> Coba lagi
              </Button>
            </StoreState>
          ) : catalog.isSemanticSearch && catalog.searchLoading ? (
            <StoreLoading label="Mencari buku yang relevan">
              <BookGridSkeleton count={6} className={styles.grid} publication />
            </StoreLoading>
          ) : catalog.isSemanticSearch && catalog.searchError ? (
            <StoreState kind="error" title="Pencarian gagal dimuat" description="Coba muat ulang pencarian atau gunakan kata kunci lain.">
              <Button className={statePrimaryAction} onClick={catalog.retrySearch}>
                <RotateCw aria-hidden="true" /> Coba lagi
              </Button>
            </StoreState>
          ) : catalog.totalCount === 0 ? (
            <StoreState kind="empty" title="Belum ada buku di etalase" description="Terbitan LPPM UPNVJ akan muncul setelah dipublikasikan." />
          ) : catalog.resultCount === 0 ? (
            <StoreState kind="empty" title="Buku tidak ditemukan" description="Coba kata kunci atau kategori lain.">
              <Button variant="outline" className={stateSecondaryAction} onClick={catalog.clearFilters}>Reset pencarian dan kategori</Button>
            </StoreState>
          ) : (
            <>
              <div className={styles.grid}>
                {catalog.paginatedBooks.map((book) => (
                  <ProductCard key={book.id} book={book} className={cn(theme.publicationCard, styles.catalogCard)} />
                ))}
              </div>

              <div className={styles.pagination}>
                <p className={styles.paginationSummary}>
                  Menampilkan <span className="font-semibold text-(--home-ink)">{catalog.startIndex + 1}–{catalog.startIndex + catalog.paginatedBooks.length}</span> dari{" "}
                  <span className="font-semibold text-(--home-ink)">{catalog.resultCount}</span> buku
                </p>

                <nav aria-label="Navigasi halaman etalase" className={styles.paginationNav}>
                  <button
                    type="button"
                    disabled={catalog.safePage <= 1}
                    onClick={() => catalog.handlePageChange(catalog.safePage - 1)}
                    className={styles.pageButton}
                    aria-label="Halaman sebelumnya"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Sebelumnya</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-1">
                    {catalog.pageTokens.map((token) => {
                      if (typeof token !== "number") {
                        return (
                          <span key={token} className="px-1.5 text-sm text-(--home-muted)" aria-hidden="true">
                            ...
                          </span>
                        );
                      }

                      const isActive = token === catalog.safePage;
                      return (
                        <button
                          key={token}
                          type="button"
                          onClick={() => catalog.handlePageChange(token)}
                          aria-current={isActive ? "page" : undefined}
                          aria-label={`Halaman ${token}`}
                          className={cn(styles.pageNumber, isActive && styles.pageNumberActive)}
                        >
                          {token}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={catalog.safePage >= catalog.totalPages}
                    onClick={() => catalog.handlePageChange(catalog.safePage + 1)}
                    className={styles.pageButton}
                    aria-label="Halaman berikutnya"
                  >
                    <span className="hidden sm:inline">Berikutnya</span>
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </nav>
              </div>
            </>
          )}
        </section>
      </div>

      <ShopFooter contentClassName={theme.homeGutter} />
    </div>
  );
}
