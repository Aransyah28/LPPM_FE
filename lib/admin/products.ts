import { formatAuthors, parseFlexibleDate } from "@/lib/format";
import type { Book, ProductStatus } from "@/lib/types";

export const ADMIN_PRODUCTS_PAGE_SIZE = 15;

export type ProductTabFilter = "all" | "published" | "archived" | "discounted";
export type ProductSortField =
  | "judul"
  | "kategori"
  | "harga"
  | "status"
  | "terakhirDiubah";
export type DraftSortField = "judul" | "kategori" | "harga" | "terakhirDiubah";

export const PRODUCT_STATUS_RANK: Record<ProductStatus, number> = {
  published: 1,
  archived: 2,
  draft: 3,
};

export function hasActiveBookDiscount(book: Book): boolean {
  return Boolean(book.discount && book.discount.originalPrice > book.harga);
}

export function computeMaxPriceCeiling(books: Book[]): number {
  if (!books || books.length === 0) return 300000;
  const maxVal = Math.max(...books.map((b) => b.harga || 0));
  const rounded = Math.ceil(maxVal / 50000) * 50000;
  return Math.max(rounded, 200000);
}

export function computeCatalogTabCounts(books: Book[]) {
  let countPublished = 0;
  let countArchived = 0;
  let countDraft = 0;
  let countDiscounted = 0;

  for (const book of books) {
    if (book.status === "published") countPublished += 1;
    else if (book.status === "archived") countArchived += 1;
    else if (book.status === "draft") countDraft += 1;

    if (book.status !== "draft" && hasActiveBookDiscount(book)) {
      countDiscounted += 1;
    }
  }

  return {
    countPublished,
    countArchived,
    countDraft,
    countDiscounted,
    countCatalogTotal: countPublished + countArchived,
  };
}

export interface FilterAndSortBooksOptions {
  mode: "catalog" | "drafts";
  activeTab?: ProductTabFilter;
  searchQuery: string;
  appliedCategories: string[];
  appliedMinPrice: number | null;
  appliedMaxPrice: number | null;
  sortField: ProductSortField;
  sortDirection: "asc" | "desc";
}

export function filterAndSortAdminBooks(
  books: Book[],
  options: FilterAndSortBooksOptions,
): Book[] {
  const {
    mode,
    activeTab = "all",
    searchQuery,
    appliedCategories,
    appliedMinPrice,
    appliedMaxPrice,
    sortField,
    sortDirection,
  } = options;
  const q = searchQuery.trim().toLowerCase();

  return books
    .filter((book) => {
      if (mode === "drafts") {
        if (book.status !== "draft") return false;
      } else {
        if (book.status === "draft") return false;
        if (activeTab === "published" && book.status !== "published") return false;
        if (activeTab === "archived" && book.status !== "archived") return false;
        if (activeTab === "discounted" && !hasActiveBookDiscount(book)) {
          return false;
        }
      }

      if (q) {
        const match =
          book.judul.toLowerCase().includes(q) ||
          book.kategori.toLowerCase().includes(q) ||
          formatAuthors(book.daftarPenulis, book.penulis).toLowerCase().includes(q) ||
          (book.isbn || "").toLowerCase().includes(q);
        if (!match) return false;
      }

      if (
        appliedCategories.length > 0 &&
        !appliedCategories.some(
          (cat) => cat.trim().toLowerCase() === book.kategori.trim().toLowerCase(),
        )
      ) {
        return false;
      }

      if (appliedMinPrice !== null && book.harga < appliedMinPrice) return false;
      if (appliedMaxPrice !== null && book.harga > appliedMaxPrice) return false;

      return true;
    })
    .sort((a, b) => {
      let comparison = 0;

      if (sortField === "judul") {
        comparison = a.judul.localeCompare(b.judul, "id");
      } else if (sortField === "kategori") {
        comparison = a.kategori.localeCompare(b.kategori, "id");
      } else if (sortField === "harga") {
        comparison = a.harga - b.harga;
      } else if (sortField === "status") {
        comparison = PRODUCT_STATUS_RANK[a.status] - PRODUCT_STATUS_RANK[b.status];
      } else if (sortField === "terakhirDiubah") {
        const tsA = parseFlexibleDate(a.updatedAt, a.terakhirDiubah);
        const tsB = parseFlexibleDate(b.updatedAt, b.terakhirDiubah);
        comparison = tsA - tsB;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
}

export function validateBulkDiscountPercent(
  raw: string,
): { ok: true; percent: number } | { ok: false; message: string } {
  const pct = Number.parseInt(raw, 10);
  if (!Number.isFinite(pct) || pct < 1 || pct > 99) {
    return { ok: false, message: "Persentase diskon harus antara 1% hingga 99%." };
  }
  return { ok: true, percent: pct };
}

export function parsePriceFilterInput(
  raw: string,
  fallback: number,
  ceiling: number,
): number {
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(ceiling, Math.max(0, parsed));
}

export function normalizePriceFilterRange(
  minRaw: string,
  maxRaw: string,
  ceiling: number,
): { minPrice: number; maxPrice: number } {
  const nextMin = parsePriceFilterInput(minRaw, 0, ceiling);
  const nextMax = Math.max(nextMin, parsePriceFilterInput(maxRaw, ceiling, ceiling));
  return { minPrice: nextMin, maxPrice: nextMax };
}
