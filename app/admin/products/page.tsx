"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Filter, Percent, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { BookCover } from "@/components/admin/book-cover";
import { BookPriceCell } from "@/components/admin/book-price-cell";
import { DebouncedSearchInput } from "@/components/admin/debounced-search-input";
import { ProductFilterDialog } from "@/components/admin/product-filter-dialog";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { formatAuthors, parseFlexibleDate } from "@/lib/format";
import type { Book, ProductStatus } from "@/lib/types";
import { bulkDiscountBooks, setProductStatus, useAdminStore } from "@/stores/admin-store";

type ProductSortField = "judul" | "kategori" | "harga" | "stok" | "status" | "terakhirDiubah";

const PRODUCT_STATUS_RANK: Record<ProductStatus, number> = {
  published: 1,
  archived: 2,
  draft: 3,
};

export default function KelolaProdukPage() {
  const books = useAdminStore((state) => state.books);
  const categories = useAdminStore((state) => state.categories);

  const [activeTab, setActiveTab] = useState<"all" | "published" | "archived" | "discounted">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [sortField, setSortField] = useState<ProductSortField>("judul");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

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

  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);
  const [isBulkDiscountOpen, setIsBulkDiscountOpen] = useState(false);
  const [bulkDiscountPercent, setBulkDiscountPercent] = useState("10");
  const [isSubmittingBulkDiscount, setIsSubmittingBulkDiscount] = useState(false);

  const countPublished = useMemo(
    () => books.filter((b) => b.status === "published").length,
    [books]
  );
  const countArchived = useMemo(
    () => books.filter((b) => b.status === "archived").length,
    [books]
  );
  const countDraft = useMemo(
    () => books.filter((b) => b.status === "draft").length,
    [books]
  );
  const countDiscounted = useMemo(
    () =>
      books.filter(
        (b) =>
          b.status !== "draft" &&
          Boolean(b.discount && b.discount.originalPrice > b.harga)
      ).length,
    [books]
  );

  const displayBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return books
      .filter((book) => {
        if (book.status === "draft") return false;
        if (activeTab === "published" && book.status !== "published") return false;
        if (activeTab === "archived" && book.status !== "archived") return false;
        if (
          activeTab === "discounted" &&
          !(book.discount && book.discount.originalPrice > book.harga)
        ) {
          return false;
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
        } else if (sortField === "status") {
          comparison = PRODUCT_STATUS_RANK[a.status] - PRODUCT_STATUS_RANK[b.status];
        } else if (sortField === "terakhirDiubah") {
          const tsA = parseFlexibleDate(a.updatedAt, a.terakhirDiubah);
          const tsB = parseFlexibleDate(b.updatedAt, b.terakhirDiubah);
          comparison = tsA - tsB;
        }

        return sortDirection === "asc" ? comparison : -comparison;
      });
  }, [
    books,
    activeTab,
    searchQuery,
    sortField,
    sortDirection,
    appliedCategories,
    appliedMinPrice,
    appliedMaxPrice,
  ]);

  const totalPages = Math.max(1, Math.ceil(displayBooks.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBooks = displayBooks.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const validSelectedBookIds = useMemo(() => {
    const existingIds = new Set(books.filter((b) => b.status !== "draft").map((b) => b.id));
    return selectedBookIds.filter((id) => existingIds.has(id));
  }, [books, selectedBookIds]);

  const selectedBookIdSet = useMemo(() => new Set(validSelectedBookIds), [validSelectedBookIds]);

  const hasSelectedDiscount = useMemo(
    () =>
      books.some(
        (book) =>
          selectedBookIdSet.has(book.id) &&
          Boolean(book.discount && book.discount.originalPrice > book.harga)
      ),
    [books, selectedBookIdSet]
  );

  const visibleBookIds = useMemo(() => paginatedBooks.map((b) => b.id), [paginatedBooks]);
  const allVisibleSelected =
    visibleBookIds.length > 0 && visibleBookIds.every((id) => selectedBookIdSet.has(id));
  const someVisibleSelected =
    visibleBookIds.some((id) => selectedBookIdSet.has(id)) && !allVisibleSelected;

  const toggleBookSelection = (bookId: string, checked: boolean) => {
    setSelectedBookIds((prev) =>
      checked ? (prev.includes(bookId) ? prev : [...prev, bookId]) : prev.filter((id) => id !== bookId)
    );
  };

  const toggleAllVisibleBooks = (checked: boolean) => {
    setSelectedBookIds((prev) => {
      if (checked) {
        const merged = new Set([...prev, ...visibleBookIds]);
        return [...merged];
      }
      const visibleSet = new Set(visibleBookIds);
      return prev.filter((id) => !visibleSet.has(id));
    });
  };

  const handleApplyBulkDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingBulkDiscount || validSelectedBookIds.length === 0) return;

    const pct = Number.parseInt(bulkDiscountPercent, 10);
    if (!Number.isFinite(pct) || pct < 1 || pct > 99) {
      toast.error("Persentase diskon harus antara 1% hingga 99%.");
      return;
    }

    setIsSubmittingBulkDiscount(true);
    try {
      const res = await bulkDiscountBooks({
        bookIds: validSelectedBookIds,
        action: "apply",
        discountPercent: pct,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setIsBulkDiscountOpen(false);
      setSelectedBookIds([]);
    } finally {
      setIsSubmittingBulkDiscount(false);
    }
  };

  const handleRemoveBulkDiscount = async () => {
    if (isSubmittingBulkDiscount || validSelectedBookIds.length === 0) return;
    setIsSubmittingBulkDiscount(true);
    try {
      const res = await bulkDiscountBooks({
        bookIds: validSelectedBookIds,
        action: "remove",
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setSelectedBookIds([]);
    } finally {
      setIsSubmittingBulkDiscount(false);
    }
  };

  const handleToggleArchive = async (book: Book) => {
    if (book.status === "published") {
      const res = await setProductStatus(book.id, "archived");
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.info(`Produk "${book.judul}" telah diarsipkan.`);
    } else {
      const res = await setProductStatus(book.id, "published");
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(`Produk "${book.judul}" kembali dipublikasikan.`);
    }
  };

  const handleSort = (key: string) => {
    const field = key as ProductSortField;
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
      key: "select",
      header: (
        <Checkbox
          checked={allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false}
          onCheckedChange={toggleAllVisibleBooks}
          aria-label="Pilih semua produk pada halaman ini"
        />
      ),
      headerClassName: "w-10",
      cellClassName: "w-10",
      render: (book) => (
        <Checkbox
          checked={selectedBookIdSet.has(book.id)}
          onCheckedChange={(checked) => toggleBookSelection(book.id, checked)}
          aria-label={`Pilih ${book.judul}`}
        />
      ),
    },
    {
      key: "judul",
      header: "Produk",
      sortKey: "judul",
      render: (book) => (
        <div className="flex items-center gap-2.5">
          <div className="relative h-11 w-8 shrink-0 overflow-hidden rounded border border-border bg-muted">
            <BookCover
              src={book.coverUrl || ""}
              alt={book.judul}
              fill
              sizes="32px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 max-w-[145px]">
            <Link
              href={`/admin/products/${book.slug || book.id}/edit`}
              className="line-clamp-1 font-normal text-foreground underline-offset-4 hover:underline"
              title={book.judul}
            >
              {book.judul}
            </Link>
            <p className="truncate text-xs font-normal text-foreground">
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
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (book) => book.kategori,
    },
    {
      key: "harga",
      header: "Harga",
      sortKey: "harga",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (book) => <BookPriceCell price={book.harga} discount={book.discount} />,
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
      key: "status",
      header: "Status",
      sortKey: "status",
      cellClassName: "whitespace-nowrap",
      render: (book) => <StatusBadge status={book.status} domain="product" />,
    },
    {
      key: "terakhirDiubah",
      header: "Diubah",
      sortKey: "terakhirDiubah",
      cellClassName: "whitespace-nowrap font-normal tabular-nums text-foreground",
      render: (book) => book.terakhirDiubah || "—",
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (book) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            href={`/admin/products/${book.slug || book.id}/edit`}
            className={buttonVariants({ variant: "outline", size: "sm", className: "font-normal" })}
          >
            Ubah
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="font-normal"
            onClick={() => void handleToggleArchive(book)}
          >
            {book.status === "published" ? "Arsipkan" : "Publikasikan"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Katalog Produk"
        description="Kelola produk yang telah dipublikasikan maupun diarsipkan pada katalog UPNVJ Press."
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/admin/products/drafts"
              className={buttonVariants({ variant: "outline" })}
            >
              <span>Draft Produk</span>
              <span className="ml-1 rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums text-foreground">
                {countDraft}
              </span>
            </Link>

            <Link
              href="/admin/products/new"
              className={buttonVariants({ variant: "default" })}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Tambah Produk</span>
            </Link>
          </div>
        }
      />

      <SectionCard contentClassName="space-y-4">
        {/* Segmented Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex h-9 items-center rounded-lg bg-muted p-1 text-sm font-medium">
            {[
              { key: "all" as const, label: "Semua Katalog", count: countPublished + countArchived },
              { key: "published" as const, label: "Published", count: countPublished },
              { key: "archived" as const, label: "Archived", count: countArchived },
              { key: "discounted" as const, label: "Diskon", count: countDiscounted },
            ].map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums ${
                      isActive ? "text-primary-foreground/80" : "text-muted-foreground"
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <DebouncedSearchInput
              key={searchResetKey}
              initialValue={searchQuery}
              placeholder="Cari judul, penulis, atau ISBN..."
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
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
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

        {validSelectedBookIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-2.5">
            <span className="text-sm font-medium tabular-nums text-foreground">
              {validSelectedBookIds.length} produk dipilih
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setBulkDiscountPercent("10");
                  setIsBulkDiscountOpen(true);
                }}
              >
                <Percent className="size-3.5" aria-hidden="true" />
                <span>Tetapkan Diskon</span>
              </Button>
              {hasSelectedDiscount && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmittingBulkDiscount}
                  onClick={() => void handleRemoveBulkDiscount()}
                >
                  Hapus Diskon
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setSelectedBookIds([])}
              >
                Batal Pilih
              </Button>
            </div>
          </div>
        )}

        <AdminDataTable
          columns={columns}
          data={paginatedBooks}
          rowKey={(book) => book.id}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
          emptyMessage="Tidak ada produk yang ditemukan."
          className="[&_th]:px-2 [&_td]:px-2"
        />

        <AdminPagination
          showingCount={paginatedBooks.length}
          totalCount={displayBooks.length}
          itemLabel="produk"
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

      {/* Modal Tetapkan Diskon Massal */}
      <Dialog open={isBulkDiscountOpen} onOpenChange={setIsBulkDiscountOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tetapkan Diskon Produk</DialogTitle>
            <DialogDescription>
              Diskon persentase akan diterapkan ke {validSelectedBookIds.length} produk terpilih berdasarkan harga normal masing-masing.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleApplyBulkDiscount} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Persentase Diskon (%) <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Input
                  type="number"
                  min={1}
                  max={99}
                  placeholder="Contoh: 15"
                  value={bulkDiscountPercent}
                  onChange={(e) => setBulkDiscountPercent(e.target.value)}
                  className="pr-8 tabular-nums"
                  required
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                  %
                </span>
              </div>
              <p className="text-xs font-normal text-muted-foreground">
                Masukkan angka 1 sampai 99. Harga jual setelah diskon akan dihitung otomatis.
              </p>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsBulkDiscountOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSubmittingBulkDiscount}>
                {isSubmittingBulkDiscount ? "Menyimpan..." : "Terapkan Diskon"}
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
        onApply={({ categories: cats, minPrice, maxPrice }) => {
          setAppliedCategories(cats);
          setAppliedMinPrice(minPrice);
          setAppliedMaxPrice(maxPrice);
          setCurrentPage(1);
          toast.success("Filter produk berhasil diterapkan.");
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
