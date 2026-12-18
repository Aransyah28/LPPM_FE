"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Book } from "@/lib/types";

type CatalogState = {
  books: Book[];
  cacheBooks: (books: Book[], replace: boolean) => void;
  removeBook: (identifier: string) => void;
};

export const useCatalogStore = create<CatalogState>()(
  persist(
    (set) => ({
      books: [],
      cacheBooks: (books, replace) =>
        set((state) => {
          if (replace) return { books };

          const byId = new Map(state.books.map((book) => [book.id, book]));
          for (const book of books) byId.set(book.id, book);
          return { books: [...byId.values()] };
        }),
      removeBook: (identifier) =>
        set((state) => ({
          books: state.books.filter((book) => book.id !== identifier && book.slug !== identifier),
        })),
    }),
    {
      name: "lppm-catalog-storage",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (state) => ({ books: state.books }),
      migrate: (state) => {
        const books = (state as Partial<CatalogState> | undefined)?.books;
        // Keep API records for existing carts and discard the old mock catalog.
        return {
          books: (books ?? []).filter(
            (book) => book.status === "published" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(book.id)
          ),
        };
      },
    }
  )
);
