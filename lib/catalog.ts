import { apiRequest, type ApiResponse } from "@/lib/api";
import type { Book, BookSearchMeta, BookSearchResult } from "@/lib/types";
import { useCatalogStore } from "@/stores/catalog-store";

const MAX_PAGE_SIZE = 100;

export type BookCollections = {
  latest: Book[];
  promotions: Book[];
  bestsellers: Book[];
};

export async function fetchBookCollections(_key: null, signal: AbortSignal): Promise<ApiResponse<BookCollections>> {
  const response = await apiRequest<BookCollections>("/book-collections", { signal, cache: "no-store" }, null);
  if (response.ok && response.data && !signal.aborted) {
    const { latest, promotions, bestsellers } = response.data;
    useCatalogStore.getState().cacheBooks([...latest, ...promotions, ...bestsellers], false);
  }
  return response;
}

export async function fetchPublishedBooks(limit: number | null, signal: AbortSignal): Promise<ApiResponse<Book[]>> {
  const requestPage = (page: number) =>
    apiRequest<Book[]>(`/books?sort=newest&limit=${limit ?? MAX_PAGE_SIZE}&page=${page}`, {
      signal,
      cache: "no-store",
    }, null);

  const firstPage = await requestPage(1);
  if (!firstPage.ok || !firstPage.data || signal.aborted) return firstPage;

  const books = [...firstPage.data];
  const totalPages = limit === null ? (firstPage.meta?.totalPages ?? 1) : 1;
  // The catalog filters all pages, while recommendations use only the first page.
  for (let page = 2; page <= totalPages; page += 1) {
    const nextPage = await requestPage(page);
    if (!nextPage.ok || !nextPage.data || signal.aborted) return nextPage;
    books.push(...nextPage.data);
  }

  const published = books.filter((book) => book.status === "published");
  useCatalogStore.getState().cacheBooks(published, limit === null);
  return { ...firstPage, data: published };
}

export async function fetchPublishedBook(identifier: string, signal: AbortSignal): Promise<ApiResponse<Book>> {
  const response = await apiRequest<Book>(`/books/${encodeURIComponent(identifier)}`, {
    signal,
    cache: "no-store",
  }, null);

  if (signal.aborted) return response;

  const { cacheBooks, removeBook } = useCatalogStore.getState();
  if (response.status === 404 || (response.data && response.data.status !== "published")) {
    removeBook(identifier);
    return { ok: false, status: 404, message: "Buku tidak ditemukan." };
  }
  if (response.ok && response.data) cacheBooks([response.data], false);
  return response;
}

export async function searchPublishedBooks(
  query: string,
  limit: number,
  signal: AbortSignal
): Promise<ApiResponse<BookSearchResult[]> & { searchMeta?: BookSearchMeta }> {
  const params = new URLSearchParams({ q: query.trim(), limit: String(limit) });
  const response = await apiRequest<BookSearchResult[]>(
    `/books/search?${params.toString()}`,
    { signal, cache: "no-store" },
    null
  );

  if (response.ok && response.data && !signal.aborted) {
    useCatalogStore.getState().cacheBooks(response.data, false);
  }

  return {
    ...response,
    searchMeta: response.meta as unknown as BookSearchMeta | undefined,
  };
}

export function getBookPreview(book: Book) {
  const preview = book.previewDokumen;
  if (!preview || !/^(https?:\/\/|\/(?![/\\]))/i.test(preview.url)) return null;
  return preview;
}
