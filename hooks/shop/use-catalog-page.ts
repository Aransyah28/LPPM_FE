"use client";

import { useEffect, useMemo, useState, type RefObject } from "react";

import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { useDebouncedSearch } from "@/hooks/use-debounced-search";
import {
  buildCatalogPageTokens,
  CATALOG_PAGE_SIZE,
  fetchPublishedBooks,
  filterAndSortCatalogBooks,
  groupBookCategories,
  searchPublishedBooks,
  sortCatalogBooks,
  type CatalogSortOption,
} from "@/lib/shop/catalog";
import { trackSearchSignal } from "@/lib/shop/recommendations";
import type { BookSearchResult } from "@/lib/types";

// `GET /books/search` caps `limit` at 50; the catalogue is small enough that
// this returns every relevant hit and pagination stays client-side.
const SEMANTIC_SEARCH_LIMIT = 50;

type SemanticSearchState = {
  keyword: string;
  results: BookSearchResult[];
  error: string | null;
};

export function useCatalogPage(refs: {
  searchInput: RefObject<HTMLInputElement | null>;
  resultsSection: RefObject<HTMLElement | null>;
}) {
  const { searchInput, resultsSection } = refs;
  const { response, retry } = useCatalogRequest(null, fetchPublishedBooks);
  const books = response?.data;
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [sortBy, setSortBy] = useState<CatalogSortOption>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [searchState, setSearchState] = useState<SemanticSearchState | null>(null);
  const [searchAttempt, setSearchAttempt] = useState(0);

  const search = useDebouncedSearch(
    (value) => {
      setSearchKeyword(value);
      setCurrentPage(1);
    },
    "",
    400,
  );

  useEffect(() => {
    const initialQuery = new URLSearchParams(window.location.search).get("q")?.trim();
    if (initialQuery) {
      search.apply(initialQuery);
    }
    // Apply initial query parameter once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const appliedKeyword = searchKeyword.trim();
  const isSemanticSearch = appliedKeyword.length > 0;

  // Keyword searches use the hybrid semantic endpoint instead of the local
  // title/author/ISBN filter, so English queries also match Indonesian books.
  useEffect(() => {
    if (!appliedKeyword) return;

    const controller = new AbortController();
    const keyword = appliedKeyword;
    void searchPublishedBooks(keyword, SEMANTIC_SEARCH_LIMIT, controller.signal).then((res) => {
      if (controller.signal.aborted) return;
      if (!res.ok || !res.data) {
        setSearchState({
          keyword,
          results: [],
          error: res.message || "Pencarian gagal dimuat.",
        });
        return;
      }
      setSearchState({ keyword, results: res.data, error: null });
      trackSearchSignal(keyword);
    });

    return () => controller.abort();
  }, [appliedKeyword, searchAttempt]);

  // A result set only applies to the keyword it was fetched for. While a new
  // keyword is in flight (or a retry is pending) the derived state is "loading".
  const searchMatches = isSemanticSearch && searchState?.keyword === appliedKeyword;
  const searchResults = searchMatches ? searchState.results : null;
  const searchLoading = isSemanticSearch && !searchMatches;
  const searchError = searchMatches ? searchState.error : null;

  const categories = useMemo(() => groupBookCategories(books), [books]);

  const filteredBooks = useMemo(() => {
    if (!isSemanticSearch) {
      return filterAndSortCatalogBooks(books, "", selectedCategory, sortBy);
    }
    if (!searchResults) return [];
    const inCategory =
      selectedCategory === null
        ? searchResults
        : searchResults.filter((book) => book.kategori === selectedCategory);
    // The default "newest" option keeps semantic relevance order while searching.
    return sortBy === "newest" ? inCategory : sortCatalogBooks(inCategory, sortBy);
  }, [books, isSemanticSearch, searchResults, selectedCategory, sortBy]);

  const resultCount = filteredBooks.length;
  const totalCount = books?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(resultCount / CATALOG_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * CATALOG_PAGE_SIZE;
  const paginatedBooks = filteredBooks.slice(startIndex, startIndex + CATALOG_PAGE_SIZE);
  const pageTokens = buildCatalogPageTokens(safePage, totalPages);

  function handleCategoryChange(category: string | null) {
    setSelectedCategory(category);
    setCurrentPage(1);
  }

  function handleSortChange(nextSort: CatalogSortOption) {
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

  function retrySearch() {
    setSearchState(null);
    setSearchAttempt((current) => current + 1);
  }

  return {
    response,
    retry,
    search,
    appliedKeyword,
    isSemanticSearch,
    searchLoading,
    searchError,
    retrySearch,
    categories,
    selectedCategory,
    sortBy,
    resultCount,
    totalCount,
    totalPages,
    safePage,
    startIndex,
    paginatedBooks,
    pageTokens,
    handleCategoryChange,
    handleSortChange,
    handlePageChange,
    clearSearch,
    clearFilters,
  };
}
