"use client";

import { ArrowRight, BookOpen, Loader2, RotateCw, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { Fragment, useRef } from "react";

import { BookCover } from "@/components/shared/book-cover";
import theme from "@/components/shop/layout/store-theme.module.css";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useProductSearchDialog } from "@/hooks/shop/use-product-search";
import { formatAuthors, formatRupiah } from "@/lib/format";
import {
  buildSynopsisSnippet,
  formatSearchMatchLocation,
  normalizeHighlightTerms,
  splitHighlightSegments,
  SUGGESTED_SEARCH_KEYWORDS,
} from "@/lib/shop/search";
import { cn } from "@/lib/utils";
import styles from "./product-search-dialog.module.css";

function HighlightText({ text, terms }: { text: string; terms: string[] }) {
  const segments = splitHighlightSegments(text, terms);

  return (
    <>
      {segments.map((segment, index) =>
        segment.highlighted ? (
          <mark key={`${index}-${segment.text}`} className={styles.highlightMark}>
            {segment.text}
          </mark>
        ) : (
          <Fragment key={index}>{segment.text}</Fragment>
        ),
      )}
    </>
  );
}

export function ProductSearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const search = useProductSearchDialog(open, onOpenChange, inputRef);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(theme.storeTheme, theme.storeDialogShell, styles.searchDialog)}>
        <DialogHeader className={styles.header}>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight text-(--home-ink)">
            <Sparkles className="size-4 text-(--home-accent)" aria-hidden="true" />
            Cari Buku LPPM
          </DialogTitle>
          <DialogDescription className="text-xs text-(--home-muted) sm:text-sm">
            Menelusuri relevansi <strong className="font-semibold text-(--home-ink)">semantik lintas bahasa</strong>{" "}
            dari <strong className="font-semibold text-(--home-ink)">judul</strong> dan{" "}
            <strong className="font-semibold text-(--home-ink)">sinopsis</strong> setiap buku — cari dalam bahasa
            Indonesia atau Inggris.
          </DialogDescription>
        </DialogHeader>

        <div className={styles.inputSection}>
          <div className={styles.inputWrap}>
            <Search
              className="pointer-events-none absolute left-3 size-4 text-(--home-muted)"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              role="searchbox"
              enterKeyHint="search"
              value={search.inputValue}
              onChange={(event) => search.handleInputChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  search.flushSearch();
                }
              }}
              aria-label="Kata kunci pencarian buku"
              placeholder="Ketik judul, topik, atau potongan sinopsis (mis. AI, keamanan siber, UMKM)..."
              className={styles.searchInput}
            />
            {search.inputValue ? (
              <button
                type="button"
                onClick={search.handleClear}
                aria-label="Bersihkan kata kunci"
                className="absolute right-2 grid size-7 place-items-center text-(--home-muted) hover:bg-(--home-mat) hover:text-(--home-accent)"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {search.searchMeta && (search.searchMeta.relatedTerms?.length ?? 0) > 0 && search.activeQuery ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-(--home-muted)">
              <span>Topik terkait aktif:</span>
              {search.searchMeta.relatedTerms.slice(0, 5).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => search.handleSuggestionClick(term)}
                  className="border border-(--home-line) bg-(--home-paper) px-2 py-0.5 text-[11px] font-medium text-(--home-accent) hover:border-(--home-accent)"
                >
                  {term}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {search.hasQuery && !search.isLoading && !search.errorMessage && search.results.length > 0 ? (
          <div className={styles.filterStrip}>
            <p className="text-xs font-medium tabular-nums text-(--home-ink)" aria-live="polite">
              {search.totalCount > search.results.length
                ? `Menampilkan ${search.results.length} paling relevan dari ${search.totalCount} buku`
                : `Ditemukan ${search.results.length} buku relevan`}
            </p>
            <div className={styles.scopeTabs} role="group" aria-label="Filter lokasi kecocokan">
              <button
                type="button"
                onClick={() => search.setScope("all")}
                aria-pressed={search.scope === "all"}
                className={cn(styles.scopeTab, search.scope === "all" && styles.scopeTabActive)}
              >
                Semua ({search.results.length})
              </button>
              <button
                type="button"
                onClick={() => search.setScope("judul")}
                aria-pressed={search.scope === "judul"}
                className={cn(styles.scopeTab, search.scope === "judul" && styles.scopeTabActive)}
              >
                Judul ({search.titleCount})
              </button>
              <button
                type="button"
                onClick={() => search.setScope("deskripsi")}
                aria-pressed={search.scope === "deskripsi"}
                className={cn(styles.scopeTab, search.scope === "deskripsi" && styles.scopeTabActive)}
              >
                Sinopsis ({search.descCount})
              </button>
            </div>
          </div>
        ) : null}

        <div className={styles.resultsBody}>
          {!search.hasQuery ? (
            <div className="py-3">
              {(search.forYou.isLoading || search.forYou.results.length > 0) && (
                <div className="mb-6">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-(--home-muted)">
                      <Sparkles className="size-3.5 text-(--home-accent)" aria-hidden="true" />
                      Untukmu
                    </p>
                    <span className="text-[11px] text-(--home-muted)">
                      {search.forYou.personalized ? "Sesuai aktivitasmu" : "Pilihan populer"}
                    </span>
                  </div>
                  {search.forYou.isLoading && search.forYou.results.length === 0 ? (
                    <div className="flex items-center justify-center gap-2.5 py-8 text-sm text-(--home-muted)">
                      <Loader2 className="size-4 animate-spin text-(--home-accent)" aria-hidden="true" />
                      Menyiapkan rekomendasi...
                    </div>
                  ) : (
                    <ul className="mt-3 space-y-2" aria-label="Rekomendasi untukmu">
                      {search.forYou.results.slice(0, 5).map((book) => {
                        const href = `/catalog/${encodeURIComponent(book.slug || book.id)}`;
                        return (
                          <li key={book.id}>
                            <Link href={href} onClick={() => onOpenChange(false)} className={styles.resultItem}>
                              <div className={styles.resultThumb}>
                                <BookCover
                                  src={book.coverUrl || book.gambarProduk?.[0] || ""}
                                  alt={book.judul}
                                  fill
                                  sizes="80px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  {book.kategori ? (
                                    <span className="text-[11px] font-medium text-(--home-muted)">
                                      {book.kategori}
                                    </span>
                                  ) : (
                                    <span />
                                  )}
                                  <span className="text-xs font-semibold tabular-nums text-(--home-ink)">
                                    {formatRupiah(book.harga)}
                                  </span>
                                </div>
                                <h3 className="mt-1 text-sm font-semibold leading-snug text-(--home-ink) sm:text-base">
                                  {book.judul}
                                </h3>
                                <p className="mt-0.5 text-xs text-(--home-muted)">
                                  {formatAuthors(book.daftarPenulis, book.penulis)}
                                </p>
                                <p className="mt-1.5 line-clamp-1 text-[11px] font-medium text-(--home-accent)">
                                  {book.recommendation.reason}
                                </p>
                              </div>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
              <p className="text-xs font-semibold uppercase tracking-wider text-(--home-muted)">
                Contoh Topik Pencarian
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUGGESTED_SEARCH_KEYWORDS.map((keyword) => (
                  <button
                    key={keyword}
                    type="button"
                    onClick={() => search.handleSuggestionClick(keyword)}
                    className={styles.suggestionPill}
                  >
                    {keyword}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-(--home-muted)">
                Hasil diurutkan berdasarkan kemiripan makna judul dan sinopsis, digabung dengan kemunculan kata
                kunci. Coba juga pertanyaan dalam bahasa Inggris untuk buku berbahasa Indonesia.
              </p>
            </div>
          ) : search.isLoading ? (
            <div className="flex items-center justify-center gap-2.5 py-12 text-sm text-(--home-muted)">
              <Loader2 className="size-4 animate-spin text-(--home-accent)" aria-hidden="true" />
              Mencari kecocokan makna pada judul &amp; sinopsis...
            </div>
          ) : search.errorMessage ? (
            <div className="py-10 text-center">
              <p className="text-sm text-(--home-muted)">{search.errorMessage}</p>
              <button
                type="button"
                onClick={search.handleRetry}
                className="mt-4 inline-flex items-center gap-2 border border-(--home-line) bg-(--home-paper) px-4 py-2 text-xs font-semibold text-(--home-ink) hover:border-(--home-accent) hover:text-(--home-accent)"
              >
                <RotateCw className="size-3.5" aria-hidden="true" />
                Coba lagi
              </button>
            </div>
          ) : search.filteredResults.length === 0 ? (
            <div className="py-10 text-center">
              <BookOpen className="mx-auto size-7 text-(--home-muted)" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-(--home-ink)">
                {search.results.length > 0
                  ? "Tidak ada hasil pada tab filter ini."
                  : `Tidak ada buku yang cocok dengan "${search.activeQuery}".`}
              </p>
              <p className="mt-1 text-xs text-(--home-muted)">
                {search.results.length > 0
                  ? "Pilih tab Semua untuk melihat seluruh kecocokan."
                  : "Coba gunakan kata kunci topik umum, atau tulis topiknya dalam bahasa Inggris."}
              </p>
            </div>
          ) : (
            <ul className="space-y-3" aria-label="Hasil pencarian buku">
              {search.filteredResults.map((book) => {
                const href = `/catalog/${encodeURIComponent(book.slug || book.id)}`;
                const terms = normalizeHighlightTerms(
                  search.activeQuery,
                  book.searchMatch.matchedTerms,
                );
                const snippet = buildSynopsisSnippet(book.deskripsi, terms);
                const matchLocation = formatSearchMatchLocation(
                  book.searchMatch.matchedIn,
                  book.searchMatch.isSemanticOnly,
                );

                return (
                  <li key={book.id}>
                    <Link
                      href={href}
                      onClick={() => onOpenChange(false)}
                      className={styles.resultItem}
                    >
                      <div className={styles.resultThumb}>
                        <BookCover
                          src={book.coverUrl || book.gambarProduk?.[0] || ""}
                          alt={book.judul}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="border border-(--home-line) bg-(--home-hero) px-2 py-0.5 text-[11px] font-semibold text-(--home-accent)">
                              {matchLocation}
                            </span>
                            {book.kategori ? (
                              <span className="text-[11px] font-medium text-(--home-muted)">
                                {book.kategori}
                              </span>
                            ) : null}
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-(--home-ink)">
                            {formatRupiah(book.harga)}
                          </span>
                        </div>

                        <h3 className="mt-1.5 text-sm font-semibold leading-snug text-(--home-ink) sm:text-base">
                          <HighlightText text={book.judul} terms={terms} />
                        </h3>

                        <p className="mt-0.5 text-xs text-(--home-muted)">
                          {formatAuthors(book.daftarPenulis, book.penulis)}
                        </p>

                        {snippet ? (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-(--home-muted) sm:text-[13px]">
                            <HighlightText text={snippet} terms={terms} />
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className={styles.footer}>
          <p className="text-xs text-(--home-muted)">
            Klik buku untuk langsung membuka halaman detailnya.
          </p>
          <button
            type="button"
            onClick={search.goToCatalogResults}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-(--home-accent) hover:underline"
          >
            Buka Etalase Lengkap
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
