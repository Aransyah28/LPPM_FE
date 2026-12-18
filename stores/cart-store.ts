"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";

import { apiRequest, getAuthToken } from "@/lib/api";
import type { Book, CartItem } from "@/lib/types";
import { useCatalogStore } from "@/stores/catalog-store";

// Match the order API's quantity limit per item.
export const MAX_ORDER_ITEM_QUANTITY = 99;

type BackendCartItem = {
  bookId: string;
  qty: number;
  hargaSnapshot: number;
  book?: Book;
};

type BackendCart = {
  id: string;
  items: BackendCartItem[];
  totalItems: number;
  subtotal: number;
};

type CartActionResult = { ok: boolean; message: string };

type CartState = {
  items: CartItem[];
  selectedBookIds: string[];
  syncedUserId: string | null;
  isSyncing: boolean;
  syncCart: (userId?: string | null) => Promise<void>;
  resetCartState: () => void;
  addItem: (book: Book) => Promise<CartActionResult>;
  increaseQty: (bookId: string) => Promise<CartActionResult>;
  decreaseQty: (bookId: string) => Promise<CartActionResult>;
  removeItem: (bookId: string) => Promise<CartActionResult>;
  clearCart: () => Promise<CartActionResult>;
  setBookSelected: (bookId: string, selected: boolean) => void;
  setSelectedBookIds: (bookIds: string[]) => void;
  consumeOrderedItems: (orderedItems: CartItem[]) => Promise<void>;
};

let inFlightSync: Promise<void> | null = null;

function mapBackendCart(cart: BackendCart): CartItem[] {
  const booksToCache = cart.items
    .map((entry) => entry.book)
    .filter((book): book is Book => Boolean(book));
  if (booksToCache.length > 0) {
    useCatalogStore.getState().cacheBooks(booksToCache, false);
  }

  return cart.items.map((entry) => ({
    bookId: entry.bookId,
    qty: entry.qty,
    hargaSnapshot: entry.book?.harga ?? entry.hargaSnapshot,
    judul: entry.book?.judul,
    coverUrl: entry.book?.coverUrl,
  }));
}

function pruneSelection(selectedBookIds: string[], items: CartItem[]): string[] {
  const valid = new Set(items.map((item) => item.bookId));
  return selectedBookIds.filter((id) => valid.has(id));
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      selectedBookIds: [],
      syncedUserId: null,
      isSyncing: false,

      resetCartState: () => {
        set({ items: [], selectedBookIds: [], syncedUserId: null, isSyncing: false });
      },

      syncCart: async (userId) => {
        const token = getAuthToken();
        if (!token) {
          get().resetCartState();
          return;
        }

        if (inFlightSync) {
          return inFlightSync;
        }

        set({ isSyncing: true });
        inFlightSync = (async () => {
          try {
            const res = await apiRequest<BackendCart>("/cart", { cache: "no-store" }, token);
            if (getAuthToken() !== token) return;

            if (res.ok && res.data) {
              const items = mapBackendCart(res.data);
              set((state) => ({
                items,
                selectedBookIds: pruneSelection(state.selectedBookIds, items),
                syncedUserId: userId ?? state.syncedUserId ?? "__authenticated__",
                isSyncing: false,
              }));
              return;
            }

            if (res.status === 401 || res.status === 403) {
              get().resetCartState();
              return;
            }

            set({ isSyncing: false });
          } finally {
            inFlightSync = null;
            if (get().isSyncing) {
              set({ isSyncing: false });
            }
          }
        })();

        return inFlightSync;
      },

      addItem: async (book) => {
        const token = getAuthToken();
        if (!token) {
          return { ok: false, message: "Silakan masuk terlebih dahulu untuk menambahkan buku ke keranjang." };
        }

        const prevItems = get().items;
        const prevSelected = get().selectedBookIds;
        const existing = prevItems.find((item) => item.bookId === book.id);

        if (existing && existing.qty >= MAX_ORDER_ITEM_QUANTITY) {
          return { ok: false, message: `Maksimal ${MAX_ORDER_ITEM_QUANTITY} unit per buku.` };
        }

        set((state) => {
          const target = state.items.find((item) => item.bookId === book.id);
          if (target) {
            return {
              items: state.items.map((item) =>
                item.bookId === book.id
                  ? { ...item, qty: item.qty + 1, hargaSnapshot: book.harga }
                  : item,
              ),
            };
          }
          return {
            items: [
              ...state.items,
              {
                bookId: book.id,
                qty: 1,
                hargaSnapshot: book.harga,
                judul: book.judul,
                coverUrl: book.coverUrl,
              },
            ],
          };
        });

        const res = await apiRequest<BackendCart>(
          "/cart/items",
          {
            method: "POST",
            body: JSON.stringify({ bookId: book.id, qty: 1 }),
          },
          token,
        );

        if (!res.ok || !res.data) {
          set({ items: prevItems, selectedBookIds: prevSelected });
          return { ok: false, message: res.message || "Gagal menambahkan buku ke keranjang." };
        }

        const items = mapBackendCart(res.data);
        set((state) => ({
          items,
          selectedBookIds: pruneSelection(state.selectedBookIds, items),
        }));
        return { ok: true, message: res.message || "Buku ditambahkan ke keranjang." };
      },

      increaseQty: async (bookId) => {
        const token = getAuthToken();
        if (!token) {
          return { ok: false, message: "Silakan masuk terlebih dahulu." };
        }

        const prevItems = get().items;
        const prevSelected = get().selectedBookIds;
        const current = prevItems.find((item) => item.bookId === bookId);
        if (!current) {
          return { ok: false, message: "Item keranjang tidak ditemukan." };
        }
        if (current.qty >= MAX_ORDER_ITEM_QUANTITY) {
          return { ok: false, message: `Maksimal ${MAX_ORDER_ITEM_QUANTITY} unit per buku.` };
        }

        const nextQty = current.qty + 1;
        set({
          items: prevItems.map((item) =>
            item.bookId === bookId ? { ...item, qty: nextQty } : item,
          ),
        });

        const res = await apiRequest<BackendCart>(
          `/cart/items/${encodeURIComponent(bookId)}`,
          {
            method: "PATCH",
            body: JSON.stringify({ qty: nextQty }),
          },
          token,
        );

        if (!res.ok || !res.data) {
          set({ items: prevItems, selectedBookIds: prevSelected });
          return { ok: false, message: res.message || "Gagal memperbarui jumlah buku." };
        }

        const items = mapBackendCart(res.data);
        set((state) => ({
          items,
          selectedBookIds: pruneSelection(state.selectedBookIds, items),
        }));
        return { ok: true, message: res.message || "Jumlah item diperbarui." };
      },

      decreaseQty: async (bookId) => {
        const token = getAuthToken();
        if (!token) {
          return { ok: false, message: "Silakan masuk terlebih dahulu." };
        }

        const prevItems = get().items;
        const prevSelected = get().selectedBookIds;
        const current = prevItems.find((item) => item.bookId === bookId);
        if (!current) {
          return { ok: false, message: "Item keranjang tidak ditemukan." };
        }

        const nextQty = current.qty - 1;
        const optimisticItems = prevItems
          .map((item) => (item.bookId === bookId ? { ...item, qty: nextQty } : item))
          .filter((item) => item.qty > 0);
        set({
          items: optimisticItems,
          selectedBookIds: pruneSelection(prevSelected, optimisticItems),
        });

        const res =
          nextQty > 0
            ? await apiRequest<BackendCart>(
                `/cart/items/${encodeURIComponent(bookId)}`,
                {
                  method: "PATCH",
                  body: JSON.stringify({ qty: nextQty }),
                },
                token,
              )
            : await apiRequest<BackendCart>(
                `/cart/items/${encodeURIComponent(bookId)}`,
                { method: "DELETE" },
                token,
              );

        if (!res.ok || !res.data) {
          set({ items: prevItems, selectedBookIds: prevSelected });
          return { ok: false, message: res.message || "Gagal memperbarui jumlah buku." };
        }

        const items = mapBackendCart(res.data);
        set((state) => ({
          items,
          selectedBookIds: pruneSelection(state.selectedBookIds, items),
        }));
        return { ok: true, message: res.message || "Jumlah item diperbarui." };
      },

      removeItem: async (bookId) => {
        const token = getAuthToken();
        if (!token) {
          return { ok: false, message: "Silakan masuk terlebih dahulu." };
        }

        const prevItems = get().items;
        const prevSelected = get().selectedBookIds;
        const optimisticItems = prevItems.filter((item) => item.bookId !== bookId);
        set({
          items: optimisticItems,
          selectedBookIds: prevSelected.filter((id) => id !== bookId),
        });

        const res = await apiRequest<BackendCart>(
          `/cart/items/${encodeURIComponent(bookId)}`,
          { method: "DELETE" },
          token,
        );

        if (!res.ok || !res.data) {
          set({ items: prevItems, selectedBookIds: prevSelected });
          return { ok: false, message: res.message || "Gagal menghapus buku dari keranjang." };
        }

        const items = mapBackendCart(res.data);
        set((state) => ({
          items,
          selectedBookIds: pruneSelection(state.selectedBookIds, items),
        }));
        return { ok: true, message: res.message || "Buku dihapus dari keranjang." };
      },

      clearCart: async () => {
        const token = getAuthToken();
        if (!token) {
          return { ok: false, message: "Silakan masuk terlebih dahulu." };
        }

        const prevItems = get().items;
        const prevSelected = get().selectedBookIds;
        set({ items: [], selectedBookIds: [] });

        const res = await apiRequest<BackendCart>("/cart", { method: "DELETE" }, token);

        if (!res.ok || !res.data) {
          set({ items: prevItems, selectedBookIds: prevSelected });
          return { ok: false, message: res.message || "Gagal mengosongkan keranjang." };
        }

        const items = mapBackendCart(res.data);
        set({ items, selectedBookIds: [] });
        return { ok: true, message: res.message || "Keranjang belanja dikosongkan." };
      },

      setBookSelected: (bookId, selected) =>
        set((state) => {
          const next = new Set(state.selectedBookIds);
          if (selected && state.items.some((item) => item.bookId === bookId)) next.add(bookId);
          else next.delete(bookId);
          return { selectedBookIds: [...next] };
        }),

      setSelectedBookIds: (bookIds) =>
        set((state) => {
          const next = new Set(bookIds);
          return {
            selectedBookIds: state.items
              .filter(({ bookId }) => next.has(bookId))
              .map(({ bookId }) => bookId),
          };
        }),

      consumeOrderedItems: async (orderedItems) => {
        const quantities = new Map(orderedItems.map(({ bookId, qty }) => [bookId, qty]));
        const previousItems = get().items;
        const remainingMap = new Map<string, number>();

        const nextItems = previousItems.flatMap((item) => {
          const orderedQty = quantities.get(item.bookId);
          if (orderedQty === undefined) return [item];
          const remainingQty = item.qty - orderedQty;
          remainingMap.set(item.bookId, Math.max(0, remainingQty));
          return remainingQty > 0 ? [{ ...item, qty: remainingQty }] : [];
        });

        set((state) => ({
          items: nextItems,
          selectedBookIds: state.selectedBookIds.filter((id) => !quantities.has(id)),
        }));

        const token = getAuthToken();
        if (!token || quantities.size === 0) return;

        await Promise.allSettled(
          Array.from(quantities.keys()).map((bookId) => {
            const remainingQty = remainingMap.get(bookId) ?? 0;
            if (remainingQty > 0) {
              return apiRequest<BackendCart>(
                `/cart/items/${encodeURIComponent(bookId)}`,
                {
                  method: "PATCH",
                  body: JSON.stringify({ qty: remainingQty }),
                },
                token,
              );
            }
            return apiRequest<BackendCart>(
              `/cart/items/${encodeURIComponent(bookId)}`,
              { method: "DELETE" },
              token,
            );
          }),
        );

        await get().syncCart();
      },
    }),
    {
      name: "lppm-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        selectedBookIds: state.selectedBookIds,
      }),
    },
  ),
);

export function useSelectedCartItems() {
  return useCartStore(
    useShallow((state) => {
      const selected = new Set(state.selectedBookIds);
      return state.items.filter(({ bookId }) => selected.has(bookId));
    }),
  );
}
