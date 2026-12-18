"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  ADMIN_CATEGORIES_PAGE_SIZE,
  filterAndSortAdminCategories,
  validateCategoryForm,
  type CategorySortField,
} from "@/lib/admin/categories";
import {
  filterValidSelectedIds,
  toggleAllVisibleIds,
  toggleIdSelection,
} from "@/lib/admin/selection";
import type { Category } from "@/lib/types";
import {
  addCategory,
  bulkDeleteCategories,
  deleteCategory,
  updateCategory,
  useAdminStore,
} from "@/stores/admin-store";

export function useAdminCategories() {
  const categories = useAdminStore((state) => state.categories);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [sortField, setSortField] = useState<CategorySortField>("nama");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(ADMIN_CATEGORIES_PAGE_SIZE);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [namaKategori, setNamaKategori] = useState("");
  const [deskripsiKategori, setDeskripsiKategori] = useState("");

  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);
  const [isSubmittingBulkDelete, setIsSubmittingBulkDelete] = useState(false);

  const filteredCategories = useMemo(
    () =>
      filterAndSortAdminCategories(
        categories,
        searchQuery,
        sortField,
        sortDirection,
      ),
    [categories, searchQuery, sortField, sortDirection],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCategories.length / pageSize),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCategories = filteredCategories.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const validSelectedCategoryIds = useMemo(
    () => filterValidSelectedIds(categories, selectedCategoryIds),
    [categories, selectedCategoryIds],
  );
  const selectedCategorySet = useMemo(
    () => new Set(validSelectedCategoryIds),
    [validSelectedCategoryIds],
  );
  const visibleCategoryIds = useMemo(
    () => paginatedCategories.map((c) => c.id),
    [paginatedCategories],
  );

  function toggleCategorySelection(categoryId: string, checked: boolean) {
    setSelectedCategoryIds((prev) =>
      toggleIdSelection(prev, categoryId, checked),
    );
  }

  function toggleAllVisibleCategories(checked: boolean) {
    setSelectedCategoryIds((prev) =>
      toggleAllVisibleIds(prev, visibleCategoryIds, checked),
    );
  }

  function handleSearchChange(val: string) {
    setSearchQuery(val);
    setCurrentPage(1);
  }

  function handleResetSearch() {
    setSearchQuery("");
    setSearchResetKey((k) => k + 1);
    setCurrentPage(1);
  }

  function handleSort(key: string) {
    const field = key as CategorySortField;
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
    setCurrentPage(1);
  }

  function handlePageSizeChange(next: number) {
    setPageSize(next);
    setCurrentPage(1);
  }

  function handleOpenAddModal() {
    setEditingCategory(null);
    setNamaKategori("");
    setDeskripsiKategori("");
    setIsModalOpen(true);
  }

  function handleOpenEditModal(cat: Category) {
    setEditingCategory(cat);
    setNamaKategori(cat.nama);
    setDeskripsiKategori(cat.deskripsi);
    setIsModalOpen(true);
  }

  async function handleSaveCategory(e: FormEvent) {
    e.preventDefault();
    const validation = validateCategoryForm(namaKategori, deskripsiKategori);
    if (!validation.ok) {
      toast.error(validation.message);
      return;
    }

    if (editingCategory) {
      const res = await updateCategory(editingCategory.id, {
        nama: validation.nama,
        deskripsi: validation.deskripsi,
      });
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    } else {
      const res = await addCategory({
        nama: validation.nama,
        deskripsi: validation.deskripsi,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
    }

    setIsModalOpen(false);
  }

  async function handleConfirmDelete() {
    if (!deletingCategory) return;
    const res = await deleteCategory(deletingCategory.id);
    if (!res.ok) {
      toast.error(res.message);
    } else {
      toast.success(res.message);
    }
    setDeletingCategory(null);
  }

  async function handleConfirmBulkDelete() {
    if (isSubmittingBulkDelete || validSelectedCategoryIds.length === 0) return;
    setIsSubmittingBulkDelete(true);
    try {
      const res = await bulkDeleteCategories(validSelectedCategoryIds);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setIsBulkDeleteConfirmOpen(false);
      setSelectedCategoryIds([]);
    } finally {
      setIsSubmittingBulkDelete(false);
    }
  }

  return {
    searchQuery,
    searchResetKey,
    sortField,
    sortDirection,
    currentPage: safePage,
    setCurrentPage,
    pageSize,
    totalPages,
    totalFilteredCount: filteredCategories.length,
    paginatedCategories,
    isModalOpen,
    setIsModalOpen,
    editingCategory,
    namaKategori,
    setNamaKategori,
    deskripsiKategori,
    setDeskripsiKategori,
    deletingCategory,
    setDeletingCategory,
    validSelectedCategoryIds,
    selectedCategorySet,
    visibleCategoryIds,
    isBulkDeleteConfirmOpen,
    setIsBulkDeleteConfirmOpen,
    isSubmittingBulkDelete,
    clearSelection: () => setSelectedCategoryIds([]),
    toggleCategorySelection,
    toggleAllVisibleCategories,
    handleSearchChange,
    handleResetSearch,
    handleSort,
    handlePageSizeChange,
    handleOpenAddModal,
    handleOpenEditModal,
    handleSaveCategory,
    handleConfirmDelete,
    handleConfirmBulkDelete,
  };
}
