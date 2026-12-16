"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import { BOOK_LIST, CATEGORY_LIST } from "@/lib/mock-content";
import { apiRequest } from "@/lib/api";
import type { Book, Category, ProductStatus } from "@/lib/types";

type CatalogState = {
  books: Book[];
  categories: Category[];
  isLoading: boolean;
  error: string | null;
  fetchBooks: (params?: { search?: string; category?: string; limit?: number }) => Promise<void>;
  fetchAdminBooks: () => Promise<void>;
  fetchCategories: () => Promise<void>;
  getBookById: (bookId: string) => Book | undefined;
  getPublishedBooks: () => Book[];
  addBook: (book: Omit<Book, "id">) => Promise<{ ok: boolean; message: string; book?: Book }>;
  updateBook: (id: string, updates: Partial<Book>) => Promise<{ ok: boolean; message: string }>;
  setProductStatus: (id: string, status: ProductStatus) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  // Category management
  addCategory: (category: Omit<Category, "id">) => Promise<{ ok: boolean; message: string }>;
  updateCategory: (id: string, updates: Partial<Category>) => Promise<{ ok: boolean; message: string }>;
  deleteCategory: (id: string) => Promise<{ ok: boolean; message: string }>;
};

export const useCatalogStore = create<CatalogState>()(
  persist(
    (set, get) => ({
      books: BOOK_LIST,
      categories: CATEGORY_LIST,
      isLoading: false,
      error: null,

      fetchBooks: async (params) => {
        set({ isLoading: true, error: null });
        const qs = new URLSearchParams();
        if (params?.search) qs.set("search", params.search);
        if (params?.category) qs.set("category", params.category);
        qs.set("limit", String(params?.limit ?? 100));
        const query = qs.toString() ? `?${qs.toString()}` : "";
        const res = await apiRequest<{ items?: Book[] } | Book[]>(`/books${query}`);
        if (res.ok && res.data) {
          const items = Array.isArray(res.data) ? res.data : res.data.items ?? [];
          set({ books: items, isLoading: false, error: null });
        } else {
          set({ isLoading: false, error: res.message || "Gagal memuat katalog buku." });
        }
      },

      fetchAdminBooks: async () => {
        set({ isLoading: true, error: null });
        const res = await apiRequest<{ items?: Book[] } | Book[]>("/admin/books");
        if (res.ok && res.data) {
          const items = Array.isArray(res.data) ? res.data : res.data.items ?? [];
          set({ books: items, isLoading: false, error: null });
        } else {
          set({ isLoading: false, error: res.message || "Gagal memuat daftar produk admin." });
        }
      },

      fetchCategories: async () => {
        const res = await apiRequest<{ items?: Category[] } | Category[]>("/categories");
        if (res.ok && res.data) {
          const items = Array.isArray(res.data) ? res.data : res.data.items ?? [];
          set({ categories: items });
        }
      },

      getBookById: (bookId) => get().books.find((book) => book.id === bookId || book.slug === bookId),

      // Only published books are visible to consumer shop
      getPublishedBooks: () =>
        get().books.filter((b) => b.status === "published"),

      addBook: async (payload) => {
        const res = await apiRequest<Book>("/admin/books", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        if (res.ok && res.data) {
          set((state) => ({ books: [res.data!, ...state.books] }));
          return { ok: true, message: "Produk berhasil ditambahkan.", book: res.data };
        }
        return { ok: false, message: res.message || "Gagal menambahkan produk." };
      },

      updateBook: async (id, updates) => {
        const res = await apiRequest<Book>(`/admin/books/${id}`, {
          method: "PATCH",
          body: JSON.stringify(updates),
        });
        if (res.ok) {
          set((state) => ({
            books: state.books.map((b) =>
              b.id === id ? { ...b, ...updates, ...(res.data || {}) } : b
            ),
          }));
          return { ok: true, message: "Produk berhasil diperbarui." };
        }
        return { ok: false, message: res.message || "Gagal memperbarui produk." };
      },

      setProductStatus: async (id, status) => {
        const res = await apiRequest<Book>(`/admin/books/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        });
        if (res.ok) {
          set((state) => ({
            books: state.books.map((b) =>
              b.id === id ? { ...b, status, ...(res.data || {}) } : b
            ),
          }));
        }
      },

      deleteBook: async (id) => {
        const res = await apiRequest<void>(`/admin/books/${id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          set((state) => ({
            books: state.books.filter((b) => b.id !== id),
          }));
        }
      },

      addCategory: async (payload) => {
        const cleanName = payload.nama.trim();
        const res = await apiRequest<Category>("/admin/categories", {
          method: "POST",
          body: JSON.stringify({
            nama: cleanName,
            deskripsi: payload.deskripsi.trim(),
          }),
        });
        if (res.ok && res.data) {
          set((state) => ({ categories: [...state.categories, res.data!] }));
          return { ok: true, message: "Kategori berhasil ditambahkan." };
        }
        return { ok: false, message: res.message || "Gagal menambahkan kategori." };
      },

      updateCategory: async (id, updates) => {
        const res = await apiRequest<Category>(`/admin/categories/${id}`, {
          method: "PATCH",
          body: JSON.stringify(updates),
        });
        if (res.ok) {
          set((state) => ({
            categories: state.categories.map((c) =>
              c.id === id ? { ...c, ...updates, ...(res.data || {}) } : c
            ),
          }));
          return { ok: true, message: "Kategori berhasil diperbarui." };
        }
        return { ok: false, message: res.message || "Gagal memperbarui kategori." };
      },

      deleteCategory: async (id) => {
        const res = await apiRequest<void>(`/admin/categories/${id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          set((state) => ({
            categories: state.categories.filter((c) => c.id !== id),
          }));
          return { ok: true, message: "Kategori berhasil dihapus." };
        }
        return { ok: false, message: res.message || "Gagal menghapus kategori." };
      },
    }),
    {
      name: "lppm-catalog-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
