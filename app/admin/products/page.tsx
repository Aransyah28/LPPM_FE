"use client";

import Link from "next/link";
import { Percent, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/components/admin/admin-data-table";
import { AdminFormField } from "@/components/admin/admin-form-field";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { AdminSegmentedControl } from "@/components/admin/admin-segmented-control";
import {
  AdminSelectionBar,
  createSelectionColumn,
} from "@/components/admin/admin-selection-bar";
import { AdminTableToolbar } from "@/components/admin/admin-table-toolbar";
import { AffixInput } from "@/components/admin/affix-input";
import { BookPriceCell } from "@/components/admin/book-price-cell";
import { ProductFilterDialog } from "@/components/admin/product-filter-dialog";
import { StatusBadge } from "@/components/admin/status-badge";
import { BookCover } from "@/components/shared/book-cover";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SectionCard } from "@/components/ui/section-card";
import { useAdminProducts } from "@/hooks/admin/use-admin-products";
import { formatAuthors } from "@/lib/format";
import type { Book } from "@/lib/types";

export default function KelolaProdukPage() {
  const vm = useAdminProducts();

  const columns: AdminTableColumn<Book>[] = [
    createSelectionColumn<Book>({
      visibleIds: vm.visibleBookIds,
      selectedSet: vm.selectedBookIdSet,
      getRowId: (book) => book.id,
      getRowLabel: (book) => `Pilih ${book.judul}`,
      selectAllLabel: "Pilih semua produk pada halaman ini",
      onToggleRow: vm.toggleBookSelection,
      onToggleVisible: vm.toggleAllVisibleBooks,
    }),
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
      render: (book) => (
        <BookPriceCell price={book.harga} discount={book.discount} />
      ),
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
      cellClassName:
        "whitespace-nowrap font-normal tabular-nums text-foreground",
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
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "font-normal",
            })}
          >
            Ubah
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="font-normal"
            onClick={() => void vm.handleToggleArchive(book)}
          >
            {book.status === "published" ? "Arsipkan" : "Publikasikan"}
          </Button>
        </div>
      ),
    },
  ];

  const tabs = [
    {
      key: "all" as const,
      label: "Semua Katalog",
      count: vm.tabCounts.countCatalogTotal,
    },
    {
      key: "published" as const,
      label: "Published",
      count: vm.tabCounts.countPublished,
    },
    {
      key: "archived" as const,
      label: "Archived",
      count: vm.tabCounts.countArchived,
    },
    {
      key: "discounted" as const,
      label: "Diskon",
      count: vm.tabCounts.countDiscounted,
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
                {vm.tabCounts.countDraft}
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AdminSegmentedControl
            mode="plain"
            value={vm.activeTab}
            onChange={vm.handleTabChange}
            items={tabs.map((tab) => ({
              value: tab.key,
              label: tab.label,
              count: tab.count,
            }))}
          />
        </div>

        <AdminTableToolbar
          searchProps={{
            resetKey: vm.searchResetKey,
            initialValue: vm.searchQuery,
            placeholder: "Cari judul, penulis, atau ISBN...",
            onDebouncedChange: vm.handleSearchChange,
          }}
          filterButton={{
            onClick: () => vm.setIsFilterModalOpen(true),
            activeCount: vm.activeFilterCount,
          }}
          showReset={vm.hasActiveFilter}
          onReset={vm.resetAllFilters}
        />

        <AdminSelectionBar
          selectedCount={vm.validSelectedBookIds.length}
          itemLabel="produk"
          onClear={vm.clearSelection}
        >
          <Button type="button" size="sm" onClick={vm.openBulkDiscountModal}>
            <Percent className="size-3.5" aria-hidden="true" />
            <span>Tetapkan Diskon</span>
          </Button>
          {vm.hasSelectedDiscount && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={vm.isSubmittingBulkDiscount}
              onClick={() => void vm.handleRemoveBulkDiscount()}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Hapus Diskon</span>
            </Button>
          )}
        </AdminSelectionBar>

        <AdminDataTable
          columns={columns}
          data={vm.paginatedBooks}
          rowKey={(book) => book.id}
          sortField={vm.sortField}
          sortDirection={vm.sortDirection}
          onSort={vm.handleSort}
          emptyMessage="Tidak ada produk yang ditemukan."
          className="[&_th]:px-2 [&_td]:px-2"
        />

        <AdminPagination
          showingCount={vm.paginatedBooks.length}
          totalCount={vm.totalBooksCount}
          itemLabel="produk"
          currentPage={vm.currentPage}
          totalPages={vm.totalPages}
          pageSize={vm.pageSize}
          onPageChange={vm.setCurrentPage}
          onPageSizeChange={vm.handlePageSizeChange}
        />
      </SectionCard>

      <Dialog
        open={vm.isBulkDiscountOpen}
        onOpenChange={vm.setIsBulkDiscountOpen}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tetapkan Diskon Produk</DialogTitle>
            <DialogDescription>
              Diskon persentase akan diterapkan ke {vm.validSelectedBookIds.length}{" "}
              produk terpilih berdasarkan harga normal masing-masing.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={vm.handleApplyBulkDiscount} className="space-y-4 pt-1">
            <AdminFormField
              label="Persentase Diskon (%)"
              required
              helper="Masukkan angka 1 sampai 99. Harga jual setelah diskon akan dihitung otomatis."
            >
              <AffixInput
                suffix="%"
                dynamicAffixColor={false}
                type="number"
                min={1}
                max={99}
                placeholder="Contoh: 15"
                value={vm.bulkDiscountPercent}
                onChange={(e) => vm.setBulkDiscountPercent(e.target.value)}
                required
              />
            </AdminFormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => vm.setIsBulkDiscountOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={vm.isSubmittingBulkDiscount}>
                {vm.isSubmittingBulkDiscount ? "Menyimpan..." : "Terapkan Diskon"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ProductFilterDialog
        open={vm.isFilterModalOpen}
        onOpenChange={vm.setIsFilterModalOpen}
        categories={vm.categories}
        maxPriceCeiling={vm.maxPriceCeiling}
        appliedCategories={vm.appliedCategories}
        appliedMinPrice={vm.appliedMinPrice}
        appliedMaxPrice={vm.appliedMaxPrice}
        onApply={(filters) => {
          vm.applyPriceAndCategoryFilter(filters);
          toast.success("Filter produk berhasil diterapkan.");
        }}
        onReset={vm.resetPriceAndCategoryFilter}
      />
    </div>
  );
}
