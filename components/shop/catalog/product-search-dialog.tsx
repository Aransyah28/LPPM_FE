"use client";

import { ArrowRight, BookOpen, Loader2, RotateCw, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useDebouncedCallback } from "use-debounce";

import { BookCover } from "@/components/shared/book-cover";
import theme from "@/components/shop/layout/store-theme.module.css";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { searchPublishedBooks } from "@/lib/shop/catalog";
import { formatAuthors, formatRupiah } from "@/lib/format";
import type { BookSearchMeta, BookSearchResult } from "@/lib/types";
import { cn } from "@/lib/utils";
import styles from "./product-search-dialog.module.css";

type MatchScope = "all" | "judul" | "deskripsi";

const SUGGESTED_KEYWORDS = [
  "Kecerdasan Buatan",
  "Keamanan Siber",
  "UMKM & Bisnis",
  "Kesehatan Masyarakat",
  "Energi Terbarukan",
  "Psikologi Positif",
];

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeHighlightTerms(rawQuery: string, matchedTerms: string[]): string[] {
  const queryWords = rawQuery
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter((word) => word.length >= 2);
  const candidates = [
    ...(rawQuery.trim().length >= 2 ? [rawQuery.trim()] : []),
    ...matchedTerms,
    ...queryWords,
  ];
  const unique = [...new Set(candidates.map((term) => term.trim()).filter((term) => term.length >= 2))];
  return unique.sort((a, b) => b.length - a.length);
}

function HighlightText({ text, terms }: { text: string; terms: string[] }) {
  if (!text || terms.length === 0) return <>{text}</>;

  const partsPattern = terms
    .map((term) => {
      const escaped = escapeRegExp(term);
      return term.length <= 4 && !term.includes(" ") ? `\\b${escaped}\\b` : escaped;
    })
    .join("|");
  const pattern = new RegExp(`(${partsPattern})`, "gi");
  const parts = text.split(pattern);

  return (
    <>
      {parts.map((part, index): ReactNode => {
        if (!part) return null;
        if (index % 2 === 1) {
          return (
            <mark key={`${index}-${part}`} className={styles.highlightMark}>
              {part}
            </mark>
          );
        }
        return <Fragment key={index}>{part}</Fragment>;
      })}
    </>
  );
}

function buildSynopsisSnippet(description: string | undefined, terms: string[], maxLength = 165): string {
  const clean = description?.replace(/\s+/g, " ").trim() ?? "";
  if (!clean) return "";
  if (clean.length <= maxLength || terms.length === 0) {
    return clean.length > maxLength ? `${clean.slice(0, maxLength - 1).trimEnd()}â€¦` : clean;
  }

  let firstMatchIndex = -1;
  for (const term of terms) {
    const escaped = escapeRegExp(term);
    const re = term.length <= 4 && !term.includes(" ") ? new RegExp(`\\b${escaped}\\b`, "i") : new RegExp(escaped, "i");
    const match = re.exec(clean);
    if (match && (firstMatchIndex === -1 || match.index < firstMatchIndex)) {
      firstMatchIndex = match.index;
    }
  }

  if (firstMatchIndex === -1) {
    return `${clean.slice(0, maxLength - 1).trimEnd()}â€¦`;
  }

  let start = Math.max(0, firstMatchIndex - 48);
  if (start > 0) {
    const nextSpace = clean.indexOf(" ", start);
    if (nextSpace !== -1 && nextSpace < firstMatchIndex) start = nextSpace + 1;
  }

  let end = Math.min(clean.length, start + maxLength);
  if (end < clean.length) {
    const prevSpace = clean.lastIndexOf(" ", end);
    if (prevSpace > start + 40) end = prevSpace;
  }

  const slice = clean.slice(start, end).trim();
  return `${start > 0 ? "â€¦" : ""}${slice}${end < clean.length ? "â€¦" : ""}`;
}

function formatMatchLocation(matchedIn: Array<"judul" | "deskripsi">, isSemanticOnly: boolean): string {
  const hasTitle = matchedIn.includes("judul");
  const hasDesc = matchedIn.includes("deskripsi");
  if (isSemanticOnly) {
    if (hasTitle && hasDesc) return "Topik terkait Â· Judul & Sinopsis";
    if (hasTitle) return "Topik terkait Â· Judul";
    return "Topik terkait Â· Sinopsis";
  }
  if (hasTitle && hasDesc) return "Judul & Sinopsis";
  if (hasTitle) return "Judul";
  if (hasDesc) return "Sinopsis";
  return "Relevan";
}

export function ProductSearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [inputValue, setInputValue] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [scope, setScope] = useState<MatchScope>("all");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [searchMeta, setSearchMeta] = useState<BookSearchMeta | undefined>(undefined);

  const executeSearch = async (raw: string) => {
    const trimmed = raw.trim();
    abortRef.current?.abort();

    if (!trimmed) {
      setActiveQuery("");
      setResults([]);
      setSearchMeta(undefined);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setActiveQuery(trimmed);
    setScope("all");
    setIsLoading(true);
    setErrorMessage(null);

    const res = await searchPublishedBooks(trimmed, 30, controller.signal);
    if (controller.signal.aborted) return;

    setIsLoading(false);
    if (!res.ok || !res.data) {
      setResults([]);
      setSearchMeta(undefined);
      setErrorMessage(res.message || "Gagal memuat hasil pencarian.");
      return;
    }

    setResults(res.data);
    setSearchMeta(res.searchMeta);
  };

  const debouncedSearch = useDebouncedCallback((value: string) => {
    void executeSearch(value);
  }, 300);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(timer);
    }
    debouncedSearch.cancel();
    abortRef.current?.abort();
  }, [open, debouncedSearch]);

  useEffect(() => {
    return () => {
      debouncedSearch.cancel();
      abortRef.current?.abort();
    };
  }, [debouncedSearch]);

  const titleCount = useMemo(
    () => results.filter((item) => item.searchMatch.matchedIn.includes("judul")).length,
    [results]
  );
  const descCount = useMemo(
    () => results.filter((item) => item.searchMatch.matchedIn.includes("deskripsi")).length,
    [results]
  );

  const filteredResults = useMemo(() => {
    if (scope === "all") return results;
    return results.filter((item) => item.searchMatch.matchedIn.includes(scope));
  }, [results, scope]);

  const handleInputChange = (value: string) => {
    setInputValue(value);
    if (!value.trim()) {
      debouncedSearch.cancel();
      void executeSearch("");
      return;
    }
    setIsLoading(true);
    debouncedSearch(value);
  };

  const handleSuggestionClick = (keyword: string) => {
    debouncedSearch.cancel();
    setInputValue(keyword);
    void executeSearch(keyword);
    inputRef.current?.focus();
  };

  const handleClear = () => {
    debouncedSearch.cancel();
    setInputValue("");
    void executeSearch("");
    inputRef.current?.focus();
  };

  const goToCatalogResults = () => {
    onOpenChange(false);
    const trimmed = inputValue.trim();
    router.push(trimmed ? `/catalog?q=${encodeURIComponent(trimmed)}` : "/catalog");
  };

  const hasQuery = activeQuery.length > 0 || inputValue.trim().length > 0;
  const totalCount = searchMeta?.total ?? results.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(theme.storeTheme, styles.searchDialog)}>
        <DialogHeader className={styles.header}>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight text-(--home-ink)">
            <Sparkles className="size-4 text-(--home-accent)" aria-hidden="true" />
            Cari Buku LPPM
          </DialogTitle>
          <DialogDescription className="text-xs text-(--home-muted) sm:text-sm">
            Menelusuri relevansi berdasarkan <strong className="font-semibold text-(--home-ink)">judul</strong> dan{" "}
            <strong className="font-semibold text-(--home-ink)">sinopsis</strong> setiap buku.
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
              type="search"
              value={inputValue}
              onChange={(event) => handleInputChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  debouncedSearch.flush();
                }
              }}
              aria-label="Kata kunci pencarian buku"
              placeholder="Ketik judul, topik, atau potongan sinopsis (mis. AI, keamanan siber, UMKM)..."
              className={styles.searchInput}
            />
            {inputValue ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Bersihkan kata kunci"
                className="absolute right-2 grid size-7 place-items-center text-(--home-muted) hover:bg-(--home-mat) hover:text-(--home-accent)"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {searchMeta && (searchMeta.relatedTerms?.length ?? 0) > 0 && activeQuery ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-(--home-muted)">
              <span>Topik terkait aktif:</span>
              {searchMeta.relatedTerms.slice(0, 5).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => handleSuggestionClick(term)}
                  className="border border-(--home-line) bg-(--home-paper) px-2 py-0.5 text-[11px] font-medium text-(--home-accent) hover:border-(--home-accent)"
                >
                  {term}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {hasQuery && !isLoading && !errorMessage && results.length > 0 ? (
          <div className={styles.filterStrip}>
            <p className="text-xs font-medium tabular-nums text-(--home-ink)" aria-live="polite">
              {totalCount > results.length
                ? `Menampilkan ${results.length} paling relevan dari ${totalCount} buku`
                : `Ditemukan ${results.length} buku relevan`}
            </p>
            <div className={styles.scopeTabs} role="group" aria-label="Filter lokasi kecocokan">
              <button
                type="button"
                onClick={() => setScope("all")}
                aria-pressed={scope === "all"}
                className={cn(styles.scopeTab, scope === "all" && styles.scopeTabActive)}
              >
                Semua ({results.length})
              </button>
              <button
                type="button"
                onClick={() => setScope("judul")}
                aria-pressed={scope === "judul"}
                className={cn(styles.scopeTab, scope === "judul" && styles.scopeTabActive)}
              >
                Judul ({titleCount})
              </button>
              <button
                type="button"
                onClick={() => setScope("deskripsi")}
                aria-pressed={scope === "deskripsi"}
                className={cn(styles.scopeTab, scope === "deskripsi" && styles.scopeTabActive)}
              >
                Sinopsis ({descCount})
              </button>
            </div>
          </div>
        ) : null}

        <div className={styles.resultsBody}>
          {!hasQuery ? (
            <div className="py-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-(--home-muted)">
                Contoh Topik Pencarian
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUGGESTED_KEYWORDS.map((keyword) => (
                  <button
                    key={keyword}
                    type="button"
                    onClick={() => handleSuggestionClick(keyword)}
                    className={styles.suggestionPill}
                  >
                    {keyword}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-(--home-muted)">
                Hasil diurutkan otomatis berdasarkan kemiripan dan kemunculan kata kunci pada{" "}
                <span className="font-medium text-(--home-ink)">judul</span> serta{" "}
                <span className="font-medium text-(--home-ink)">sinopsis</span> buku.
              </p>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center gap-2.5 py-12 text-sm text-(--home-muted)">
              <Loader2 className="size-4 animate-spin text-(--home-accent)" aria-hidden="true" />
              Mencari kecocokan pada judul &amp; sinopsis...
            </div>
          ) : errorMessage ? (
            <div className="py-10 text-center">
              <p className="text-sm text-(--home-muted)">{errorMessage}</p>
              <button
                type="button"
                onClick={() => void executeSearch(inputValue)}
                className="mt-4 inline-flex items-center gap-2 border border-(--home-line) bg-(--home-paper) px-4 py-2 text-xs font-semibold text-(--home-ink) hover:border-(--home-accent) hover:text-(--home-accent)"
              >
                <RotateCw className="size-3.5" aria-hidden="true" />
                Coba lagi
              </button>
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="py-10 text-center">
              <BookOpen className="mx-auto size-7 text-(--home-muted)" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-(--home-ink)">
                {results.length > 0
                  ? "Tidak ada hasil pada tab filter ini."
                  : `Tidak ada buku yang cocok dengan "${activeQuery}".`}
              </p>
              <p className="mt-1 text-xs text-(--home-muted)">
                {results.length > 0
                  ? "Pilih tab Semua untuk melihat seluruh kecocokan."
                  : "Coba gunakan kata kunci topik umum yang mungkin ada di sinopsis atau judul buku."}
              </p>
            </div>
          ) : (
            <ul className="space-y-3" aria-label="Hasil pencarian buku">
              {filteredResults.map((book) => {
                const href = `/catalog/${encodeURIComponent(book.slug || book.id)}`;
                const terms = normalizeHighlightTerms(activeQuery, book.searchMatch.matchedTerms);
                const snippet = buildSynopsisSnippet(book.deskripsi, terms);
                const matchLocation = formatMatchLocation(
                  book.searchMatch.matchedIn,
                  book.searchMatch.isSemanticOnly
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
            onClick={goToCatalogResults}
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
