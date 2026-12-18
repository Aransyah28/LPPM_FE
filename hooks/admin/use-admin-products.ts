"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useProductTableFilters } from "@/hooks/admin/use-product-table-filters";
import {
  computeCatalogTabCounts,
  filterAndSortAdminBooks,
  hasActiveBookDiscount,
  validateBulkDiscountPercent,
  type ProductSortField,
  type ProductTabFilter,
} from "@/lib/admin/products";
import {
  filterValidSelectedIds,
  toggleAllVisibleIds,
  toggleIdSelection,
} from "@/lib/admin/selection";
import type { Book } from "@/lib/types";
import {
  bulkDiscountBooks,
  setProductStatus,
  useAdminStore,
} from "@/stores/admin-store";

export function useAdminProducts() {
  const books = useAdminStore((state) => state.books);
  const categories = useAdminStore((state) => state.categories);

  const [activeTab, setActiveTab] = useState<ProductTabFilter>("all");
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);
  const [isBulkDiscountOpen, setIsBulkDiscountOpen] = useState(false);
  const [bulkDiscountPercent, setBulkDiscountPercent] = useState("10");
  const [isSubmittingBulkDiscount, setIsSubmittingBulkDiscount] = useState(false);

  const filters = useProductTableFilters<ProductSortField>(books, "judul");

  const tabCounts = useMemo(() => computeCatalogTabCounts(books), [books]);

  const displayBooks = useMemo(
    () =>
      filterAndSortAdminBooks(books, {
        mode: "catalog",
        activeTab,
        searchQuery: filters.searchQuery,
        appliedCategories: filters.appliedCategories,
        appliedMinPrice: filters.appliedMinPrice,
        appliedMaxPrice: filters.appliedMaxPrice,
        sortField: filters.sortField,
        sortDirection: filters.sortDirection,
      }),
    [
      books,
      activeTab,
      filters.searchQuery,
      filters.appliedCategories,
      filters.appliedMinPrice,
      filters.appliedMaxPrice,
      filters.sortField,
      filters.sortDirection,
    ],
  );

  const totalPages = Math.max(1, Math.ceil(displayBooks.length / filters.pageSize));
  const safePage = Math.min(filters.currentPage, totalPages);
  const paginatedBooks = displayBooks.slice(
    (safePage - 1) * filters.pageSize,
    safePage * filters.pageSize,
  );

  const catalogBooks = useMemo(
    () => books.filter((b) => b.status !== "draft"),
    [books],
  );
  const validSelectedBookIds = useMemo(
    () => filterValidSelectedIds(catalogBooks, selectedBookIds),
    [catalogBooks, selectedBookIds],
  );
  const selectedBookIdSet = useMemo(
    () => new Set(validSelectedBookIds),
    [validSelectedBookIds],
  );
  const hasSelectedDiscount = useMemo(
    () =>
      books.some(
        (book) => selectedBookIdSet.has(book.id) && hasActiveBookDiscount(book),
      ),
    [books, selectedBookIdSet],
  );
  const visibleBookIds = useMemo(
    () => paginatedBooks.map((b) => b.id),
    [paginatedBooks],
  );

  function handleTabChange(nextTab: ProductTabFilter) {
    setActiveTab(nextTab);
    filters.setCurrentPage(1);
  }

  function toggleBookSelection(bookId: string, checked: boolean) {
    setSelectedBookIds((prev) => toggleIdSelection(prev, bookId, checked));
  }

  function toggleAllVisibleBooks(checked: boolean) {
    setSelectedBookIds((prev) => toggleAllVisibleIds(prev, visibleBookIds, checked));
  }

  function openBulkDiscountModal() {
    setBulkDiscountPercent("10");
    setIsBulkDiscountOpen(true);
  }

  async function handleApplyBulkDiscount(e: FormEvent) {
    e.preventDefault();
    if (isSubmittingBulkDiscount || validSelectedBookIds.length === 0) return;

    const validation = validateBulkDiscountPercent(bulkDiscountPercent);
    if (!validation.ok) {
      toast.error(validation.message);
      return;
    }

    setIsSubmittingBulkDiscount(true);
    try {
      const res = await bulkDiscountBooks({
        bookIds: validSelectedBookIds,
        action: "apply",
        discountPercent: validation.percent,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setIsBulkDiscountOpen(false);
      setSelectedBookIds([]);
    } finally {
      setIsSubmittingBulkDiscount(false);
    }
  }

  async function handleRemoveBulkDiscount() {
    if (isSubmittingBulkDiscount || validSelectedBookIds.length === 0) return;
    setIsSubmittingBulkDiscount(true);
    try {
      const res = await bulkDiscountBooks({
        bookIds: validSelectedBookIds,
        action: "remove",
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setSelectedBookIds([]);
    } finally {
      setIsSubmittingBulkDiscount(false);
    }
  }

  async function handleToggleArchive(book: Book) {
    if (book.status === "published") {
      const res = await setProductStatus(book.id, "archived");
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.info(`Produk "${book.judul}" telah diarsipkan.`);
    } else {
      const res = await setProductStatus(book.id, "published");
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(`Produk "${book.judul}" kembali dipublikasikan.`);
    }
  }

  return {
    categories,
    activeTab,
    handleTabChange,
    tabCounts,
    ...filters,
    currentPage: safePage,
    totalPages,
    totalBooksCount: displayBooks.length,
    paginatedBooks,
    validSelectedBookIds,
    selectedBookIdSet,
    hasSelectedDiscount,
    visibleBookIds,
    clearSelection: () => setSelectedBookIds([]),
    toggleBookSelection,
    toggleAllVisibleBooks,
    isBulkDiscountOpen,
    setIsBulkDiscountOpen,
    bulkDiscountPercent,
    setBulkDiscountPercent,
    isSubmittingBulkDiscount,
    openBulkDiscountModal,
    handleApplyBulkDiscount,
    handleRemoveBulkDiscount,
    handleToggleArchive,
  };
}
