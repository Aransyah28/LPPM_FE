"use client";

import { useMemo, useState } from "react";

import {
  ADMIN_PRODUCTS_PAGE_SIZE,
  computeMaxPriceCeiling,
  type ProductSortField,
} from "@/lib/admin/products";
import type { Book } from "@/lib/types";

export function useProductTableFilters<TSort extends ProductSortField>(
  books: Book[],
  defaultSortField: TSort,
) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [sortField, setSortField] = useState<TSort>(defaultSortField);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(ADMIN_PRODUCTS_PAGE_SIZE);

  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [appliedCategories, setAppliedCategories] = useState<string[]>([]);
  const [appliedMinPrice, setAppliedMinPrice] = useState<number | null>(null);
  const [appliedMaxPrice, setAppliedMaxPrice] = useState<number | null>(null);

  const maxPriceCeiling = useMemo(() => computeMaxPriceCeiling(books), [books]);

  const hasPriceFilter = appliedMinPrice !== null || appliedMaxPrice !== null;
  const activeFilterCount = appliedCategories.length + (hasPriceFilter ? 1 : 0);
  const hasActiveFilter = Boolean(searchQuery.trim()) || activeFilterCount > 0;

  function handleSearchChange(val: string) {
    setSearchQuery(val);
    setCurrentPage(1);
  }

  function handleSort(key: string) {
    const field = key as TSort;
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection(field === "terakhirDiubah" ? "desc" : "asc");
    }
    setCurrentPage(1);
  }

  function handlePageSizeChange(next: number) {
    setPageSize(next);
    setCurrentPage(1);
  }

  function applyPriceAndCategoryFilter(filters: {
    categories: string[];
    minPrice: number | null;
    maxPrice: number | null;
  }) {
    setAppliedCategories(filters.categories);
    setAppliedMinPrice(filters.minPrice);
    setAppliedMaxPrice(filters.maxPrice);
    setCurrentPage(1);
  }

  function resetPriceAndCategoryFilter() {
    setAppliedCategories([]);
    setAppliedMinPrice(null);
    setAppliedMaxPrice(null);
    setCurrentPage(1);
  }

  function resetAllFilters() {
    setSearchQuery("");
    setSearchResetKey((k) => k + 1);
    resetPriceAndCategoryFilter();
  }

  return {
    searchQuery,
    searchResetKey,
    sortField,
    sortDirection,
    currentPage,
    setCurrentPage,
    pageSize,
    maxPriceCeiling,
    isFilterModalOpen,
    setIsFilterModalOpen,
    appliedCategories,
    appliedMinPrice,
    appliedMaxPrice,
    activeFilterCount,
    hasActiveFilter,
    handleSearchChange,
    handleSort,
    handlePageSizeChange,
    applyPriceAndCategoryFilter,
    resetPriceAndCategoryFilter,
    resetAllFilters,
  };
}
