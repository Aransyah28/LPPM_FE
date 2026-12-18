"use client";

import { toast } from "sonner";

import { useAddToCart } from "@/hooks/shop/use-add-to-cart";
import { useCatalogRequest } from "@/hooks/use-catalog-request";
import {
  buildBookDetailMetadata,
  fetchPublishedBook,
  fetchPublishedBooks,
  getBookPreview,
  getRecommendedBooks,
} from "@/lib/shop/catalog";
import { getBookDiscount } from "@/lib/shop/discounts";

export function useProductDetail(identifier: string) {
  const { response, retry } = useCatalogRequest(identifier, fetchPublishedBook, {
    refreshOnFocus: true,
  });
  const { response: recommendationResponse, retry: retryRecommendations } = useCatalogRequest(
    7,
    fetchPublishedBooks,
  );
  const addToCart = useAddToCart();

  const book = response?.data;
  const discount = book ? getBookDiscount(book) : null;
  const preview = book ? getBookPreview(book) : null;
  const bookImages = book
    ? (book.gambarProduk?.length ? book.gambarProduk : [book.coverUrl].filter(Boolean))
    : [];
  const hasSynopsis = Boolean(book?.deskripsi?.trim());
  const details = book ? buildBookDetailMetadata(book) : [];
  const recommendedBooks = book
    ? getRecommendedBooks(recommendationResponse?.data, book.id, 6)
    : [];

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
    onAddToCart,
    onShare,
  };
}
