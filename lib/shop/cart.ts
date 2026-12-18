import { formatAuthors } from "@/lib/format";
import type { Book, CartItem } from "@/lib/types";

export const CART_BATCH_SIZE = 10;

export interface CartRowView {
  book: Book | undefined;
  item: CartItem;
  title: string;
  href: string | null;
  unitPrice: number;
  lineSubtotal: number;
}

export function getCartRowMeta(book: Book | undefined, hasCatalogResponse: boolean): string {
  if (book) {
    return book.kategori || formatAuthors(book.daftarPenulis, book.penulis);
  }
  return !hasCatalogResponse ? "Memuat informasi buku…" : "Buku tidak tersedia untuk dibeli";
}

export function buildCartViewModel(
  items: CartItem[],
  catalogBooks: Book[],
  selectedBookIds: string[],
) {
  const booksById = new Map(catalogBooks.map((book) => [book.id, book]));

  const rows: CartRowView[] = items.map((item) => {
    const book = booksById.get(item.bookId);
    const title = book?.judul ?? item.judul ?? "Buku LPPM";
    const href = book ? `/catalog/${encodeURIComponent(book.slug || book.id)}` : null;
    const unitPrice = book?.harga ?? item.hargaSnapshot;
    return {
      book,
      item,
      title,
      href,
      unitPrice,
      lineSubtotal: unitPrice * item.qty,
    };
  });

  const availableIds = rows.flatMap(({ book, item }) => (book ? [item.bookId] : []));
  const selectedIds = new Set(selectedBookIds);
  const selectedItems = items.filter(
    ({ bookId }) => selectedIds.has(bookId) && booksById.has(bookId),
  );
  const allSelected = availableIds.length > 0 && selectedItems.length === availableIds.length;
  const totalItems = selectedItems.reduce((acc, item) => acc + item.qty, 0);
  const subtotal = selectedItems.reduce(
    (acc, item) => acc + (booksById.get(item.bookId)?.harga ?? item.hargaSnapshot) * item.qty,
    0,
  );

  return {
    rows,
    availableIds,
    selectedIds,
    selectedItems,
    allSelected,
    totalItems,
    subtotal,
  };
}
