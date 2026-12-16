"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Filter, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { BookCover } from "@/components/admin/book-cover";
import { DebouncedSearchInput } from "@/components/admin/debounced-search-input";
import { ProductFilterDialog } from "@/components/admin/product-filter-dialog";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/section-card";
import { formatAuthors, formatRupiah, parseFlexibleDate } from "@/lib/format";
import type { Book, ProductStatus } from "@/lib/types";
import { setProductStatus, useAdminStore } from "@/stores/admin-store";

const ITEMS_PER_PAGE = 10;

type ProductSortField = "judul" | "kategori" | "harga" | "stok" | "status" | "terakhirDiubah";

const PRODUCT_STATUS_RANK: Record<ProductStatus, number> = {
  published: 1,
  archived: 2,
  draft: 3,
};

export default function KelolaProdukPage() {
  const books = useAdminStore((state) => state.books);
  const categories = useAdminStore((state) => state.categories);

  const [activeTab, setActiveTab] = useState<"all" | "published" | "archived">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [sortField, setSortField] = useState<ProductSortField>("judul");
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

  const displayBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return books
      .filter((book) => {
        if (book.status === "draft") return false;
        if (activeTab === "published" && book.status !== "published") return false;
        if (activeTab === "archived" && book.status !== "archived") return false;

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

  const totalPages = Math.max(1, Math.ceil(displayBooks.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBooks = displayBooks.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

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
      key: "status",
      header: "Status",
      sortKey: "status",
      cellClassName: "whitespace-nowrap",
      render: (book) => <StatusBadge status={book.status} domain="product" />,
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
          <Link
            href={`/admin/products/${book.slug || book.id}/edit`}
            className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Ubah
          </Link>
          {book.status === "published" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleToggleArchive(book)}
              className="h-8 border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Arsipkan
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => handleToggleArchive(book)}
              className="h-8 bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
            >
              Publikasikan Kembali
            </Button>
          )}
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
          <>
            <Link
              href="/admin/products/drafts"
              className="inline-flex h-10 items-center rounded-md border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
            >
              <span>Draft Produk</span>
              <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium tabular-nums text-slate-800">
                {countDraft}
              </span>
            </Link>

            <Link
              href="/admin/products/new"
              className="inline-flex h-10 items-center rounded-md bg-blue-600 px-4 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              <Plus className="mr-1.5 size-4" />
              Tambah Produk
            </Link>
          </>
        }
      />

      <SectionCard>
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
          <div className="flex gap-6 text-xs font-medium">
            {[
              { key: "all" as const, label: "Semua Katalog", count: countPublished + countArchived },
              { key: "published" as const, label: "Published", count: countPublished },
              { key: "archived" as const, label: "Archived", count: countArchived },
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
                className={`flex items-center gap-2 border-b-2 pb-3 transition-colors ${
                  isActive
                    ? "border-blue-600 text-blue-700"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                    isActive
                      ? "bg-blue-50 text-blue-700"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
          </div>
          <span className="pb-3 text-xs font-normal text-slate-600">
            Menampilkan produk Published &amp; Archived (Draft berada di menu Draft Produk)
          </span>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="my-5 grid grid-cols-1 items-center gap-3 md:grid-cols-[minmax(260px,1fr)_auto]">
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
          data={paginatedBooks}
          rowKey={(book) => book.id}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
          emptyMessage="Tidak ada produk yang ditemukan."
          striped
        />

        <AdminPagination
          showingCount={paginatedBooks.length}
          totalCount={displayBooks.length}
          itemLabel="produk"
          currentPage={safePage}
          totalPages={totalPages}
          pageSize={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </SectionCard>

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
