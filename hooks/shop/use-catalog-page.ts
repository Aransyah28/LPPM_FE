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
  type CatalogSortOption,
} from "@/lib/shop/catalog";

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

  const categories = useMemo(() => groupBookCategories(books), [books]);

  const filteredBooks = useMemo(
    () => filterAndSortCatalogBooks(books, searchKeyword, selectedCategory, sortBy),
    [books, searchKeyword, selectedCategory, sortBy],
  );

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

  return {
    response,
    retry,
    search,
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
