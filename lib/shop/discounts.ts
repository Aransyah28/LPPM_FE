import type { Book } from "@/lib/types";

export function getBookDiscount(book: Book) {
  const discount = book.discount;
  return discount && discount.originalPrice > book.harga ? discount : null;
}
