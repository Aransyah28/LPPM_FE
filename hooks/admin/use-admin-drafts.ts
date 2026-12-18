"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useProductTableFilters } from "@/hooks/admin/use-product-table-filters";
import {
  filterAndSortAdminBooks,
  type DraftSortField,
} from "@/lib/admin/products";
import type { Book } from "@/lib/types";
import {
  setProductStatus,
  updateBook,
  useAdminStore,
} from "@/stores/admin-store";

export function useAdminDrafts() {
  const books = useAdminStore((state) => state.books);
  const categories = useAdminStore((state) => state.categories);

  const filters = useProductTableFilters<DraftSortField>(books, "judul");

  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [formJudul, setFormJudul] = useState("");
  const [formPenulis, setFormPenulis] = useState("");
  const [formKategori, setFormKategori] = useState("");
  const [formHarga, setFormHarga] = useState("");

  const draftBooks = useMemo(
    () =>
      filterAndSortAdminBooks(books, {
        mode: "drafts",
        searchQuery: filters.searchQuery,
        appliedCategories: filters.appliedCategories,
        appliedMinPrice: filters.appliedMinPrice,
        appliedMaxPrice: filters.appliedMaxPrice,
        sortField: filters.sortField,
        sortDirection: filters.sortDirection,
      }),
    [
      books,
      filters.searchQuery,
      filters.appliedCategories,
      filters.appliedMinPrice,
      filters.appliedMaxPrice,
      filters.sortField,
      filters.sortDirection,
    ],
  );

  const totalPages = Math.max(1, Math.ceil(draftBooks.length / filters.pageSize));
  const safePage = Math.min(filters.currentPage, totalPages);
  const paginatedDrafts = draftBooks.slice(
    (safePage - 1) * filters.pageSize,
    safePage * filters.pageSize,
  );

  function handleOpenEdit(book: Book) {
    setEditingBook(book);
    setFormJudul(book.judul);
    setFormPenulis(book.penulis);
    setFormKategori(book.kategori);
    setFormHarga(book.harga.toString());
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingBook) return;

    const result = await updateBook(editingBook.id, {
      judul: formJudul,
      penulis: formPenulis,
      daftarPenulis: [formPenulis, ...(editingBook.daftarPenulis || []).slice(1)],
      kategori: formKategori,
      harga: Number.parseInt(formHarga, 10) || 0,
    });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success("Perubahan data draft berhasil disimpan.");
    setEditingBook(null);
  }

  async function handlePublishNow(book: Book) {
    const result = await setProductStatus(book.id, "published");
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(`Karya "${book.judul}" berhasil dipublikasikan ke katalog!`);
  }

  return {
    categories,
    ...filters,
    currentPage: safePage,
    totalPages,
    totalDraftsCount: draftBooks.length,
    paginatedDrafts,
    editingBook,
    setEditingBook,
    formJudul,
    setFormJudul,
    formPenulis,
    setFormPenulis,
    formKategori,
    setFormKategori,
    formHarga,
    setFormHarga,
    handleOpenEdit,
    handleSaveEdit,
    handlePublishNow,
  };
}
