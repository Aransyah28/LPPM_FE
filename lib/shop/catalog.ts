import { apiRequest, type ApiResponse } from "@/lib/api";
import { formatAuthors, formatDimensionValue } from "@/lib/format";
import { getBookDiscount } from "@/lib/shop/discounts";
import type { Book, BookSearchMeta, BookSearchResult } from "@/lib/types";
import { useCatalogStore } from "@/stores/catalog-store";

const MAX_PAGE_SIZE = 100;
export const CATALOG_PAGE_SIZE = 15;

export const CATALOG_SORT_OPTIONS = [
  { value: "newest", label: "Terbaru" },
  { value: "judul-asc", label: "Judul A–Z" },
  { value: "judul-desc", label: "Judul Z–A" },
  { value: "harga-asc", label: "Harga terendah" },
  { value: "harga-desc", label: "Harga tertinggi" },
] as const;

export type CatalogSortOption = (typeof CATALOG_SORT_OPTIONS)[number]["value"];
export type CatalogPageToken = number | "ellipsis-left" | "ellipsis-right";

export type BookCollections = {
  latest: Book[];
  promotions: Book[];
  bestsellers: Book[];
};

export async function fetchBookCollections(
  _key: null,
  signal: AbortSignal,
): Promise<ApiResponse<BookCollections>> {
  const response = await apiRequest<BookCollections>(
    "/book-collections",
    { signal, cache: "no-store" },
    null,
  );
  if (response.ok && response.data && !signal.aborted) {
    const { latest, promotions, bestsellers } = response.data;
    useCatalogStore.getState().cacheBooks([...latest, ...promotions, ...bestsellers], false);
  }
  return response;
}

export async function fetchPublishedBooks(
  limit: number | null,
  signal: AbortSignal,
): Promise<ApiResponse<Book[]>> {
  const requestPage = (page: number) =>
    apiRequest<Book[]>(
      `/books?sort=newest&limit=${limit ?? MAX_PAGE_SIZE}&page=${page}`,
      { signal, cache: "no-store" },
      null,
    );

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

export async function fetchPublishedBook(
  identifier: string,
  signal: AbortSignal,
): Promise<ApiResponse<Book>> {
  const response = await apiRequest<Book>(
    `/books/${encodeURIComponent(identifier)}`,
    { signal, cache: "no-store" },
    null,
  );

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
  signal: AbortSignal,
): Promise<ApiResponse<BookSearchResult[]> & { searchMeta?: BookSearchMeta }> {
  const params = new URLSearchParams({ q: query.trim(), limit: String(limit) });
  const response = await apiRequest<BookSearchResult[]>(
    `/books/search?${params.toString()}`,
    { signal, cache: "no-store" },
    null,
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

export function groupBookCategories(books: Book[] | undefined): Array<[string | null, number]> {
  const grouped = new Map<string | null, number>([[null, books?.length ?? 0]]);
  for (const book of books ?? []) {
    if (book.kategori) grouped.set(book.kategori, (grouped.get(book.kategori) ?? 0) + 1);
  }
  return [...grouped].sort(([a], [b]) => (a ?? "").localeCompare(b ?? "", "id"));
}

export function filterAndSortCatalogBooks(
  books: Book[] | undefined,
  searchKeyword: string,
  selectedCategory: string | null,
  sortBy: CatalogSortOption,
): Book[] {
  const normalizedKeyword = searchKeyword.trim().toLowerCase();
  const result = (books ?? []).filter((book) => {
    const matchCategory = selectedCategory === null || book.kategori === selectedCategory;
    const matchKeyword =
      normalizedKeyword.length === 0 ||
      book.judul.toLowerCase().includes(normalizedKeyword) ||
      formatAuthors(book.daftarPenulis, book.penulis).toLowerCase().includes(normalizedKeyword) ||
      book.isbn?.toLowerCase().includes(normalizedKeyword);
    return matchCategory && matchKeyword;
  });

  return result.sort((a, b) => {
    if (sortBy === "judul-asc") return a.judul.localeCompare(b.judul);
    if (sortBy === "judul-desc") return b.judul.localeCompare(a.judul);
    if (sortBy === "harga-asc") return a.harga - b.harga;
    if (sortBy === "harga-desc") return b.harga - a.harga;
    return 0;
  });
}

export function buildCatalogPageTokens(current: number, total: number): CatalogPageToken[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const tokens: CatalogPageToken[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) {
    tokens.push(start === 3 ? 2 : "ellipsis-left");
  }

  for (let page = start; page <= end; page += 1) {
    tokens.push(page);
  }

  if (end < total - 1) {
    tokens.push(end === total - 2 ? total - 1 : "ellipsis-right");
  }

  tokens.push(total);
  return tokens;
}

export function getRecommendedBooks(
  books: Book[] | undefined,
  currentBookId: string,
  limit = 6,
): Book[] {
  const recommendations = books?.filter((item) => item.id !== currentBookId) ?? [];
  const featuredDiscount = recommendations.find((item) => getBookDiscount(item));
  return featuredDiscount
    ? [featuredDiscount, ...recommendations.filter((item) => item.id !== featuredDiscount.id)].slice(0, limit)
    : recommendations.slice(0, limit);
}

export function buildBookDetailMetadata(book: Book) {
  return [
    { label: "ISBN", value: book.isbn },
    { label: "Tahun Terbit", value: book.tahunTerbit },
    { label: "Berat (kg)", value: formatDimensionValue(book.berat) },
    { label: "Panjang (cm)", value: formatDimensionValue(book.panjang) },
    { label: "Lebar (cm)", value: formatDimensionValue(book.lebar) },
    { label: "Tinggi (cm)", value: formatDimensionValue(book.tinggi) },
    { label: "Kata Kunci", value: book.kataKunci?.join(", ") },
  ].filter(({ value }) => value);
}
