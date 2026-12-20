"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { useAddToCart } from "@/hooks/shop/use-add-to-cart";
import { useBookFeedback } from "@/hooks/shop/use-session-feedback";
import { useCatalogRequest } from "@/hooks/use-catalog-request";
import type { ApiResponse } from "@/lib/api";
import {
  buildBookDetailMetadata,
  fetchPublishedBook,
  getBookPreview,
} from "@/lib/shop/catalog";
import { getBookDiscount } from "@/lib/shop/discounts";
import { fetchSimilarBooks, trackBookSignal } from "@/lib/shop/recommendations";
import type { RecommendedBook } from "@/lib/types";

const SIMILAR_LIMIT = 6;

function loadSimilarBooks(
  bookId: string,
  signal: AbortSignal,
): Promise<ApiResponse<RecommendedBook[]>> {
  if (!bookId) return Promise.resolve({ ok: true, data: [] });
  return fetchSimilarBooks(bookId, SIMILAR_LIMIT, signal);
}

export function useProductDetail(identifier: string) {
  const { response, retry } = useCatalogRequest(identifier, fetchPublishedBook, {
    refreshOnFocus: true,
  });
  const book = response?.data;
  const bookId = book?.id;
  const { response: recommendationResponse, retry: retryRecommendations } = useCatalogRequest(
    bookId ?? "",
    loadSimilarBooks,
  );
  const addToCart = useAddToCart();
  const feedback = useBookFeedback(bookId);

  // Viewing a book is a recommendation signal for the rest of the session.
  useEffect(() => {
    if (bookId) trackBookSignal("view", bookId);
  }, [bookId]);

  const discount = book ? getBookDiscount(book) : null;
  const preview = book ? getBookPreview(book) : null;
  const bookImages = book
    ? (book.gambarProduk?.length ? book.gambarProduk : [book.coverUrl].filter(Boolean))
    : [];
  const hasSynopsis = Boolean(book?.deskripsi?.trim());
  const details = book ? buildBookDetailMetadata(book) : [];
  const recommendedBooks = recommendationResponse?.data ?? [];

  async function onAddToCart() {
    if (!book) return;
    await addToCart(book, true);
  }

  async function onShare() {
    if (!book) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: book.judul, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Tautan disalin.");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        toast.error("Tautan gagal dibagikan.");
      }
    }
  }

  return {
    response,
    retry,
    recommendationResponse,
    retryRecommendations,
    book,
    discount,
    preview,
    bookImages,
    hasSynopsis,
    details,
    recommendedBooks,
    feedback,
    onAddToCart,
    onShare,
  };
}
