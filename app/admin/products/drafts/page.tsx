"use client";

import { useMemo, useState } from "react";
import { Filter, RotateCcw } from "lucide-react";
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

const ITEMS_PER_PAGE = 10;

type DraftSortField = "judul" | "kategori" | "harga" | "stok" | "terakhirDiubah";

export default function DraftProdukPage() {
  const books = useAdminStore((state) => state.books);
  const categories = useAdminStore((state) => state.categories);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [sortField, setSortField] = useState<DraftSortField>("judul");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);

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

        if (appliedCategories.length > 0 && !appliedCategories.includes(book.kategori)) {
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

  const totalPages = Math.max(1, Math.ceil(draftBooks.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedDrafts = draftBooks.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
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
          <div className="relative size-12 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
            <BookCover
              src={book.coverUrl || ""}
              alt={book.judul}
              fill
              sizes="48px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 max-w-sm">
            <p className="line-clamp-2 font-medium text-slate-900">{book.judul}</p>
            <p className="truncate text-xs font-normal text-slate-600">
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
      cellClassName: "whitespace-nowrap font-normal text-slate-700",
      render: (book) => book.kategori,
    },
    {
      key: "harga",
      header: "Harga",
      sortKey: "harga",
      numeric: true,
      cellClassName: "whitespace-nowrap font-medium text-slate-900",
      render: (book) => formatRupiah(book.harga),
    },
    {
      key: "stok",
      header: "Stok",
      sortKey: "stok",
      align: "center",
      numeric: true,
      cellClassName: "whitespace-nowrap font-medium text-slate-800",
      render: (book) => `${book.stok ?? 0}`,
    },
    {
      key: "terakhirDiubah",
      header: "Terakhir Diubah",
      sortKey: "terakhirDiubah",
      cellClassName: "whitespace-nowrap font-normal tabular-nums text-slate-700",
      render: (book) => book.terakhirDiubah || "—",
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (book) => (
        <div className="inline-flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleOpenEdit(book)}
            className="h-8 border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Ubah
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => handlePublishNow(book)}
            className="h-8 bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
          >
            Lanjutkan Publikasi
          </Button>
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

      <SectionCard>
        <div className="mb-6 grid grid-cols-1 items-center gap-3 md:grid-cols-[minmax(260px,1fr)_auto]">
          <DebouncedSearchInput
            key={searchResetKey}
            initialValue={searchQuery}
            placeholder="Cari judul, kategori, penulis, atau ISBN..."
            onDebouncedChange={(val) => {
              setSearchQuery(val);
              setCurrentPage(1);
            }}
            containerClassName="max-w-md"
            className="h-10 text-sm"
          />

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant={activeFilterCount > 0 ? "default" : "outline"}
              size="md"
              onClick={() => setIsFilterModalOpen(true)}
              className={`h-10 px-3.5 text-xs font-medium ${
                activeFilterCount > 0
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Filter className="mr-1.5 size-3.5" />
              Filter
              {activeFilterCount > 0 && (
                <span className="ml-1.5 rounded-full bg-white/25 px-1.5 py-0.5 text-[11px] font-medium tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </Button>

            {hasActiveFilter && (
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => {
                  setSearchQuery("");
                  setSearchResetKey((k) => k + 1);
                  setAppliedCategories([]);
                  setAppliedMinPrice(null);
                  setAppliedMaxPrice(null);
                  setCurrentPage(1);
                }}
                className="h-10 border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <RotateCcw className="mr-1.5 size-3.5" />
                Reset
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
          striped
        />

        <AdminPagination
          showingCount={paginatedDrafts.length}
          totalCount={draftBooks.length}
          itemLabel="produk draft"
          currentPage={safePage}
          totalPages={totalPages}
          pageSize={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </SectionCard>

      {/* Modal Ubah Data Draft */}
      <Dialog open={Boolean(editingBook)} onOpenChange={(open) => !open && setEditingBook(null)}>
        <DialogContent className="rounded-xl p-6 md:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-medium leading-6 text-slate-900">
              Ubah Data Draft
            </DialogTitle>
            <DialogDescription className="text-xs font-normal leading-5 text-slate-600">
              Perbarui rincian naskah sebelum dipublikasikan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <label className="font-medium text-slate-800">Judul Karya *</label>
              <Input
                value={formJudul}
                onChange={(e) => setFormJudul(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-medium text-slate-800">Penulis</label>
              <Input
                value={formPenulis}
                onChange={(e) => setFormPenulis(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-medium text-slate-800">Kategori *</label>
                <Select value={formKategori} onValueChange={(val) => setFormKategori(val ?? "")}>
                  <SelectTrigger className="h-9 border-slate-300 text-xs text-slate-900">
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.nama} className="text-xs">
                        {cat.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="font-medium text-slate-800">Harga (Rp) *</label>
                <Input
                  type="number"
                  value={formHarga}
                  onChange={(e) => setFormHarga(e.target.value)}
                  className="h-9 text-xs tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-medium text-slate-800">Stok (unit) *</label>
              <Input
                type="number"
                min={0}
                step={1}
                value={formStok}
                onChange={(e) => setFormStok(e.target.value)}
                className="h-9 text-xs tabular-nums"
                required
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setEditingBook(null)}
                className="border-slate-300 text-xs font-medium text-slate-700"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="md"
                className="bg-blue-600 text-xs font-medium text-white hover:bg-blue-700"
              >
                Simpan Draft
              </Button>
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
