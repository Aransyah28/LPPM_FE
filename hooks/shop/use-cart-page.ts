"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
  type RefObject,
} from "react";
import { toast } from "sonner";

import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { buildCartViewModel, CART_BATCH_SIZE } from "@/lib/shop/cart";
import { fetchPublishedBooks } from "@/lib/shop/catalog";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore } from "@/stores/cart-store";
import { useCatalogStore } from "@/stores/catalog-store";

export function useCartPage(loadMoreTarget: RefObject<HTMLDivElement | null>) {
  const { response } = useCatalogRequest(null, fetchPublishedBooks);
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const cachedBooks = useCatalogStore((state) => state.books);
  const items = useCartStore((state) => state.items);
  const syncCart = useCartStore((state) => state.syncCart);
  const increaseQty = useCartStore((state) => state.increaseQty);
  const decreaseQty = useCartStore((state) => state.decreaseQty);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const selectedBookIds = useCartStore((state) => state.selectedBookIds);
  const setBookSelected = useCartStore((state) => state.setBookSelected);
  const setSelectedBookIds = useCartStore((state) => state.setSelectedBookIds);

  const [visibleCount, setVisibleCount] = useState(CART_BATCH_SIZE);
  const [isLoadingMore, startLoadingMore] = useTransition();

  useEffect(() => {
    if (currentUserId) {
      void syncCart(currentUserId);
    }
  }, [currentUserId, syncCart]);

  const catalogBooks = useMemo(
    () => (response?.ok && response.data ? response.data : cachedBooks),
    [cachedBooks, response],
  );

  const viewModel = useMemo(
    () => buildCartViewModel(items, catalogBooks, selectedBookIds),
    [items, catalogBooks, selectedBookIds],
  );

  const hasMore = visibleCount < viewModel.rows.length;

  const loadMore = useCallback(() => {
    if (!hasMore || isLoadingMore) return;
    // Grow the rendered range so the earlier rows stay mounted.
    startLoadingMore(() => setVisibleCount((prev) => prev + CART_BATCH_SIZE));
  }, [hasMore, isLoadingMore]);

  useEffect(() => {
    const target = loadMoreTarget.current;
    if (!target || !hasMore || isLoadingMore || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) loadMore();
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, loadMore, loadMoreTarget]);

  const handleIncreaseQty = (bookId: string) => {
    void increaseQty(bookId).then((res) => {
      if (!res.ok) toast.error(res.message);
    });
  };

  const handleDecreaseQty = (bookId: string) => {
    void decreaseQty(bookId).then((res) => {
      if (!res.ok) toast.error(res.message);
    });
  };

  const handleRemoveItem = (bookId: string) => {
    void removeItem(bookId).then((res) => {
      if (!res.ok) toast.error(res.message);
    });
  };

  const handleClearCart = () => {
    void clearCart().then((res) => {
      if (!res.ok) toast.error(res.message);
    });
  };

  const handleToggleAll = () => {
    setSelectedBookIds(viewModel.allSelected ? [] : viewModel.availableIds);
  };

  const handlePrepareCheckout = () => {
    setSelectedBookIds(viewModel.selectedItems.map(({ bookId }) => bookId));
  };

  return {
    hasCatalogResponse: Boolean(response),
    visibleCount,
    isLoadingMore,
    hasMore,
    loadMore,
    setBookSelected,
    handleToggleAll,
    handlePrepareCheckout,
    handleIncreaseQty,
    handleDecreaseQty,
    handleRemoveItem,
    handleClearCart,
    ...viewModel,
  };
}
