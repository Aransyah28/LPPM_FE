import type { Category } from "@/lib/types";

export const ADMIN_CATEGORIES_PAGE_SIZE = 15;
export type CategorySortField = "nama" | "deskripsi";

export function filterAndSortAdminCategories(
  categories: Category[],
  searchQuery: string,
  sortField: CategorySortField,
  sortDirection: "asc" | "desc",
): Category[] {
  const q = searchQuery.trim().toLowerCase();
  const filtered = !q
    ? categories
    : categories.filter(
        (c) =>
          c.nama.toLowerCase().includes(q) ||
          c.deskripsi.toLowerCase().includes(q),
      );

  return [...filtered].sort((a, b) => {
    const valA = sortField === "nama" ? a.nama : a.deskripsi || "";
    const valB = sortField === "nama" ? b.nama : b.deskripsi || "";
    const cmp = valA.localeCompare(valB, "id");
    return sortDirection === "asc" ? cmp : -cmp;
  });
}

export function validateCategoryForm(
  nama: string,
  deskripsi: string,
): { ok: true; nama: string; deskripsi: string } | { ok: false; message: string } {
  const cleanName = nama.trim();
  if (!cleanName) {
    return { ok: false, message: "Nama kategori wajib diisi." };
  }
  return {
    ok: true,
    nama: cleanName,
    deskripsi: deskripsi.trim(),
  };
}
