"use client";

import { ChevronDown, ChevronLeft, ChevronRight, RotateCw, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ProductCard } from "@/components/shop/catalog/product-card";
import { ShopFooter } from "@/components/shop/layout/shop-footer";
import { BookGridSkeleton, StoreLoading } from "@/components/shop/layout/store-loading";
import { StoreState, statePrimaryAction, stateSecondaryAction } from "@/components/shop/layout/store-state";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Button } from "@/components/ui/button";
import { InputWithIcon } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { useDebouncedSearch } from "@/hooks/use-debounced-search";
import { fetchPublishedBooks } from "@/lib/shop/catalog";
import { formatAuthors } from "@/lib/format";
import { cn } from "@/lib/utils";
import styles from "./catalog.module.css";

const sortOptions = [
  { value: "newest", label: "Terbaru" },
  { value: "judul-asc", label: "Judul Aâ€“Z" },
  { value: "judul-desc", label: "Judul Zâ€“A" },
  { value: "harga-asc", label: "Harga terendah" },
  { value: "harga-desc", label: "Harga tertinggi" },
] as const;

type SortOption = typeof sortOptions[number]["value"];
type PageToken = number | "ellipsis-left" | "ellipsis-right";

const CATALOG_PAGE_SIZE = 15;

function buildPageTokens(current: number, total: number): PageToken[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) {
    tokens.push(start === 3 ? 2 : "ellipsis-left");
  }

  for (let page = start; page <= end; page += 1) {
    tokens.push(page);
  }

  if (end < total - 1) {
    tokens.push(end === total - 2 ? total - 1 : "ellipsis-right");
  }

  tokens.push(total);
  return tokens;
}

export default function EtalasePage() {
  const { response, retry } = useCatalogRequest(null, fetchPublishedBooks);
  const books = response?.data;
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const search = useDebouncedSearch((value) => {
    setSearchKeyword(value);
    setCurrentPage(1);
  });

  useEffect(() => {
    const initialQuery = new URLSearchParams(window.location.search).get("q")?.trim();
    if (initialQuery) {
      search.apply(initialQuery);
    }
    // Apply initial query parameter once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = useMemo(() => {
    const grouped = new Map<string | null, number>([[null, books?.length ?? 0]]);
    for (const book of books ?? []) {
      if (book.kategori) grouped.set(book.kategori, (grouped.get(book.kategori) ?? 0) + 1);
    }
    return [...grouped].sort(([a], [b]) => (a ?? "").localeCompare(b ?? "", "id"));
  }, [books]);

  const filteredBooks = useMemo(() => {
    const normalizedKeyword = searchKeyword.trim().toLowerCase();
    const result = (books ?? []).filter((book) => {
      const matchCategory = selectedCategory === null || book.kategori === selectedCategory;
      const matchKeyword =
        normalizedKeyword.length === 0 ||
        book.judul.toLowerCase().includes(normalizedKeyword) ||
        formatAuthors(book.daftarPenulis, book.penulis).toLowerCase().includes(normalizedKeyword) ||
        book.isbn?.toLowerCase().includes(normalizedKeyword);
      return matchCategory && matchKeyword;
    });

    return result.sort((a, b) => {
      if (sortBy === "judul-asc") return a.judul.localeCompare(b.judul);
      if (sortBy === "judul-desc") return b.judul.localeCompare(a.judul);
      if (sortBy === "harga-asc") return a.harga - b.harga;
      if (sortBy === "harga-desc") return b.harga - a.harga;
      return 0; // "newest" keeps original order
    });
  }, [books, searchKeyword, selectedCategory, sortBy]);
  const searchInput = useRef<HTMLInputElement>(null);
  const resultsSection = useRef<HTMLElement>(null);
  const resultCount = filteredBooks.length;
  const totalCount = books?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(resultCount / CATALOG_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * CATALOG_PAGE_SIZE;
  const paginatedBooks = filteredBooks.slice(startIndex, startIndex + CATALOG_PAGE_SIZE);
  const pageTokens = buildPageTokens(safePage, totalPages);

  function handleCategoryChange(category: string | null) {
    setSelectedCategory(category);
    setCurrentPage(1);
  }

  function handleSortChange(nextSort: SortOption) {
    setSortBy(nextSort);
    setCurrentPage(1);
  }

  function handlePageChange(nextPage: number) {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setCurrentPage(clamped);
    resultsSection.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function clearSearch() {
    search.clear();
    setCurrentPage(1);
    searchInput.current?.focus();
  }

  function clearFilters() {
    setSelectedCategory(null);
    clearSearch();
  }

  return (
    <div className={cn(theme.storeTheme, "-mt-6")}>
      <div className="border-b border-(--home-line) bg-(--home-hero) py-7 text-center sm:py-9">
        <h1 className={cn(theme.homeGutter, "text-3xl font-semibold tracking-tight sm:text-4xl")}>Etalase Buku</h1>
      </div>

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
              {categories.map(([name, count]) => (
                <li key={name === null ? "all" : `category:${name}`}>
                  <button
                    type="button"
                    onClick={() => handleCategoryChange(name)}
                    aria-pressed={selectedCategory === name}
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
                value={search.value}
                onChange={search.onChange}
                onKeyDown={search.onKeyDown}
                aria-label="Cari judul, penulis, atau ISBN"
                placeholder="Cari judul, penulis, atau ISBN"
                className={cn(styles.control, "pl-9 pr-10")}
                iconClassName="text-(--home-muted)"
              />
              {search.value && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-sm text-(--home-muted) hover:bg-(--home-hero) focus-visible:outline-2 focus-visible:outline-(--home-accent)"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Both category controls synchronize with the same selected value. */}
            <label className={styles.mobileCategory} htmlFor="kategori-ponsel">
              <span className="text-xs font-medium text-(--home-muted)">Kategori</span>
              <span className="relative block min-w-0">
                <select
                  id="kategori-ponsel"
                  className={cn(styles.control, styles.select)}
                  value={selectedCategory ?? ""}
                  disabled={!response?.ok}
                  onChange={(event) => handleCategoryChange(event.target.value || null)}
                >
                  {categories.map(([name]) => (
                    <option key={name === null ? "all" : `category:${name}`} value={name ?? ""}>{name ?? "Semua kategori"}</option>
                  ))}
                </select>
                <ChevronDown className={styles.chevron} aria-hidden="true" />
              </span>
            </label>

            <label className={styles.sort} htmlFor="urutan-buku">
              <span className="text-xs font-medium text-(--home-muted)">Urutkan</span>
              <span className="relative block min-w-0">
                <select id="urutan-buku" value={sortBy} onChange={(event) => handleSortChange(event.target.value as SortOption)} className={cn(styles.control, styles.select)}>
                  {sortOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
                <ChevronDown className={styles.chevron} aria-hidden="true" />
              </span>
            </label>
          </div>

          {!response ? (
            <StoreLoading label="Memuat katalog buku">
              <BookGridSkeleton count={6} className={styles.grid} publication />
            </StoreLoading>
          ) : !response.ok ? (
            <StoreState kind="error" title="Katalog gagal dimuat" description="Coba muat ulang untuk melihat koleksi buku LPPM Store.">
              <Button className={statePrimaryAction} onClick={retry}>
                <RotateCw aria-hidden="true" /> Coba lagi
              </Button>
            </StoreState>
          ) : totalCount === 0 ? (
            <StoreState kind="empty" title="Belum ada buku di etalase" description="Terbitan LPPM UPNVJ akan muncul setelah dipublikasikan." />
          ) : resultCount === 0 ? (
            <StoreState kind="empty" title="Buku tidak ditemukan" description="Coba kata kunci atau kategori lain.">
              <Button variant="outline" className={stateSecondaryAction} onClick={clearFilters}>Reset pencarian dan kategori</Button>
            </StoreState>
          ) : (
            <>
              <div className={styles.grid}>
                {paginatedBooks.map((book) => (
                  <ProductCard key={book.id} book={book} className={cn(theme.publicationCard, styles.catalogCard)} />
                ))}
              </div>

              <div className={styles.pagination}>
                <p className={styles.paginationSummary}>
                  Menampilkan <span className="font-semibold text-(--home-ink)">{startIndex + 1}â€“{startIndex + paginatedBooks.length}</span> dari{" "}
                  <span className="font-semibold text-(--home-ink)">{resultCount}</span> buku
                </p>

                <nav aria-label="Navigasi halaman etalase" className={styles.paginationNav}>
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => handlePageChange(safePage - 1)}
                    className={styles.pageButton}
                    aria-label="Halaman sebelumnya"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Sebelumnya</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-1">
                    {pageTokens.map((token) => {
                      if (typeof token !== "number") {
                        return (
                          <span key={token} className="px-1.5 text-sm text-(--home-muted)" aria-hidden="true">
                            ...
                          </span>
                        );
                      }

                      const isActive = token === safePage;
                      return (
                        <button
                          key={token}
                          type="button"
                          onClick={() => handlePageChange(token)}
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
                    disabled={safePage >= totalPages}
                    onClick={() => handlePageChange(safePage + 1)}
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
