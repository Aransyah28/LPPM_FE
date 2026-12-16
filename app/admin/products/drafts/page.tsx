"use client";

import { useMemo, useState } from "react";
import { Filter, MoreHorizontal, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { BookCover } from "@/components/admin/book-cover";
import { DebouncedSearchInput } from "@/components/admin/debounced-search-input";
import { ProductFilterDialog } from "@/components/admin/product-filter-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { SectionCard } from "@/components/ui/section-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatAuthors, formatRupiah, parseFlexibleDate } from "@/lib/format";
import type { Book } from "@/lib/types";
import { setProductStatus, updateBook, useAdminStore } from "@/stores/admin-store";

type DraftSortField = "judul" | "kategori" | "harga" | "stok" | "terakhirDiubah";

export default function DraftProdukPage() {
  const books = useAdminStore((state) => state.books);
  const categories = useAdminStore((state) => state.categories);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [sortField, setSortField] = useState<DraftSortField>("judul");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const maxPriceCeiling = useMemo(() => {
    if (!books || books.length === 0) return 300000;
    const maxVal = Math.max(...books.map((b) => b.harga || 0));
    const rounded = Math.ceil(maxVal / 50000) * 50000;
    return Math.max(rounded, 200000);
  }, [books]);

  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [appliedCategories, setAppliedCategories] = useState<string[]>([]);
  const [appliedMinPrice, setAppliedMinPrice] = useState<number | null>(null);
  const [appliedMaxPrice, setAppliedMaxPrice] = useState<number | null>(null);

  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [formJudul, setFormJudul] = useState("");
  const [formPenulis, setFormPenulis] = useState("");
  const [formKategori, setFormKategori] = useState("");
  const [formHarga, setFormHarga] = useState("");
  const [formStok, setFormStok] = useState("10");

  const draftBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return books
      .filter((book) => {
        if (book.status !== "draft") return false;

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
            (cat) => cat.trim().toLowerCase() === book.kategori.trim().toLowerCase()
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
        } else if (sortField === "stok") {
          comparison = (a.stok ?? 0) - (b.stok ?? 0);
        } else if (sortField === "terakhirDiubah") {
          const tsA = parseFlexibleDate(a.updatedAt, a.terakhirDiubah);
          const tsB = parseFlexibleDate(b.updatedAt, b.terakhirDiubah);
          comparison = tsA - tsB;
        }

        return sortDirection === "asc" ? comparison : -comparison;
      });
  }, [
    books,
    searchQuery,
    sortField,
    sortDirection,
    appliedCategories,
    appliedMinPrice,
    appliedMaxPrice,
  ]);

  const totalPages = Math.max(1, Math.ceil(draftBooks.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedDrafts = draftBooks.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleOpenEdit = (book: Book) => {
    setEditingBook(book);
    setFormJudul(book.judul);
    setFormPenulis(book.penulis);
    setFormKategori(book.kategori);
    setFormHarga(book.harga.toString());
    setFormStok(book.stok.toString());
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;

    const result = await updateBook(editingBook.id, {
      judul: formJudul,
      penulis: formPenulis,
      daftarPenulis: [formPenulis, ...(editingBook.daftarPenulis || []).slice(1)],
      kategori: formKategori,
      harga: parseInt(formHarga, 10) || 0,
      stok: parseInt(formStok, 10) || 0,
    });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success("Perubahan data draft berhasil disimpan.");
    setEditingBook(null);
  };

  const handlePublishNow = async (book: Book) => {
    const result = await setProductStatus(book.id, "published");
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(`Karya "${book.judul}" berhasil dipublikasikan ke katalog!`);
  };

  const handleSort = (key: string) => {
    const field = key as DraftSortField;
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection(field === "terakhirDiubah" ? "desc" : "asc");
    }
    setCurrentPage(1);
  };

  const hasPriceFilter = appliedMinPrice !== null || appliedMaxPrice !== null;
  const activeFilterCount = appliedCategories.length + (hasPriceFilter ? 1 : 0);
  const hasActiveFilter = Boolean(searchQuery.trim()) || activeFilterCount > 0;

  const columns: AdminTableColumn<Book>[] = [
    {
      key: "judul",
      header: "Produk",
      sortKey: "judul",
      render: (book) => (
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-8 shrink-0 overflow-hidden rounded border border-border bg-muted">
            <BookCover
              src={book.coverUrl || ""}
              alt={book.judul}
              fill
              sizes="32px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 max-w-sm">
            <button
              type="button"
              onClick={() => handleOpenEdit(book)}
              className="line-clamp-1 text-left font-normal text-foreground underline-offset-4 hover:underline"
            >
              {book.judul}
            </button>
            <p className="truncate text-xs font-normal text-muted-foreground">
              {formatAuthors(book.daftarPenulis, book.penulis)}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "kategori",
      header: "Kategori",
      sortKey: "kategori",
      cellClassName: "whitespace-nowrap font-normal text-muted-foreground",
      render: (book) => book.kategori,
    },
    {
      key: "harga",
      header: "Harga",
      sortKey: "harga",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (book) => formatRupiah(book.harga),
    },
    {
      key: "stok",
      header: "Stok",
      sortKey: "stok",
      align: "center",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (book) => `${book.stok ?? 0}`,
    },
    {
      key: "terakhirDiubah",
      header: "Terakhir Diubah",
      sortKey: "terakhirDiubah",
      cellClassName: "whitespace-nowrap font-normal tabular-nums text-muted-foreground",
      render: (book) => book.terakhirDiubah || "—",
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (book) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleOpenEdit(book)}
          >
            Ubah
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label={`Aksi lain untuk ${book.judul}`} />
              }
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={() => void handlePublishNow(book)}>
                Lanjutkan Publikasi
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Draft Produk"
        description="Kelola produk yang belum dipublikasikan dan lanjutkan proses publikasi setelah data lengkap."
        backHref="/admin/products"
        backLabel="Kembali ke Katalog"
      />

      <SectionCard contentClassName="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <DebouncedSearchInput
              key={searchResetKey}
              initialValue={searchQuery}
              placeholder="Cari judul, kategori, penulis, atau ISBN..."
              onDebouncedChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
              containerClassName="w-72 lg:w-80"
            />

            <Button
              type="button"
              variant="outline"
              onClick={() => setIsFilterModalOpen(true)}
              className="border-dashed"
            >
              <Filter className="size-4" aria-hidden="true" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="ml-1 rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold tabular-nums text-foreground">
                  {activeFilterCount}
                </span>
              )}
            </Button>

            {hasActiveFilter && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setSearchQuery("");
                  setSearchResetKey((k) => k + 1);
                  setAppliedCategories([]);
                  setAppliedMinPrice(null);
                  setAppliedMaxPrice(null);
                  setCurrentPage(1);
                }}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>Reset</span>
              </Button>
            )}
          </div>
        </div>

        <AdminDataTable
          columns={columns}
          data={paginatedDrafts}
          rowKey={(book) => book.id}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
          emptyMessage="Tidak ada produk draft saat ini."
        />

        <AdminPagination
          showingCount={paginatedDrafts.length}
          totalCount={draftBooks.length}
          itemLabel="produk draft"
          currentPage={safePage}
          totalPages={totalPages}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setCurrentPage(1);
          }}
        />
      </SectionCard>

      {/* Modal Ubah Data Draft */}
      <Dialog open={Boolean(editingBook)} onOpenChange={(open) => !open && setEditingBook(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ubah Data Draft</DialogTitle>
            <DialogDescription>
              Perbarui rincian naskah sebelum dipublikasikan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Judul Karya *</label>
              <Input
                value={formJudul}
                onChange={(e) => setFormJudul(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Penulis</label>
              <Input
                value={formPenulis}
                onChange={(e) => setFormPenulis(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Kategori *</label>
                <Select value={formKategori} onValueChange={(val) => setFormKategori(val ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.nama}>
                        {cat.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Harga (Rp) *</label>
                <Input
                  type="number"
                  value={formHarga}
                  onChange={(e) => setFormHarga(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Stok (unit) *</label>
              <Input
                type="number"
                min={0}
                step={1}
                value={formStok}
                onChange={(e) => setFormStok(e.target.value)}
                className="tabular-nums"
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingBook(null)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Draft</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ProductFilterDialog
        open={isFilterModalOpen}
        onOpenChange={setIsFilterModalOpen}
        categories={categories}
        maxPriceCeiling={maxPriceCeiling}
        appliedCategories={appliedCategories}
        appliedMinPrice={appliedMinPrice}
        appliedMaxPrice={appliedMaxPrice}
        description="Pilih satu atau beberapa filter untuk mempersempit daftar produk draft."
        onApply={({ categories: cats, minPrice, maxPrice }) => {
          setAppliedCategories(cats);
          setAppliedMinPrice(minPrice);
          setAppliedMaxPrice(maxPrice);
          setCurrentPage(1);
          toast.success("Filter produk draft berhasil diterapkan.");
        }}
        onReset={() => {
          setAppliedCategories([]);
          setAppliedMinPrice(null);
          setAppliedMaxPrice(null);
          setCurrentPage(1);
        }}
      />
    </div>
  );
}
