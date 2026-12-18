"use client";

import { toast } from "sonner";

import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/components/admin/admin-data-table";
import { AdminFormField } from "@/components/admin/admin-form-field";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { AdminTableToolbar } from "@/components/admin/admin-table-toolbar";
import { BookPriceCell } from "@/components/admin/book-price-cell";
import { ProductFilterDialog } from "@/components/admin/product-filter-dialog";
import { BookCover } from "@/components/shared/book-cover";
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
import { useAdminDrafts } from "@/hooks/admin/use-admin-drafts";
import { formatAuthors } from "@/lib/format";
import type { Book } from "@/lib/types";

export default function DraftProdukPage() {
  const vm = useAdminDrafts();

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
              onClick={() => vm.handleOpenEdit(book)}
              className="line-clamp-1 text-left font-normal text-foreground underline-offset-4 hover:underline"
            >
              {book.judul}
            </button>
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
      key: "terakhirDiubah",
      header: "Terakhir Diubah",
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="font-normal"
            onClick={() => vm.handleOpenEdit(book)}
          >
            Ubah
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="font-normal"
            onClick={() => void vm.handlePublishNow(book)}
          >
            Publikasikan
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

      <SectionCard contentClassName="space-y-4">
        <AdminTableToolbar
          searchProps={{
            resetKey: vm.searchResetKey,
            initialValue: vm.searchQuery,
            placeholder: "Cari judul, kategori, penulis, atau ISBN...",
            onDebouncedChange: vm.handleSearchChange,
          }}
          filterButton={{
            onClick: () => vm.setIsFilterModalOpen(true),
            activeCount: vm.activeFilterCount,
          }}
          showReset={vm.hasActiveFilter}
          onReset={vm.resetAllFilters}
        />

        <AdminDataTable
          columns={columns}
          data={vm.paginatedDrafts}
          rowKey={(book) => book.id}
          sortField={vm.sortField}
          sortDirection={vm.sortDirection}
          onSort={vm.handleSort}
          emptyMessage="Tidak ada produk draft saat ini."
        />

        <AdminPagination
          showingCount={vm.paginatedDrafts.length}
          totalCount={vm.totalDraftsCount}
          itemLabel="produk draft"
          currentPage={vm.currentPage}
          totalPages={vm.totalPages}
          pageSize={vm.pageSize}
          onPageChange={vm.setCurrentPage}
          onPageSizeChange={vm.handlePageSizeChange}
        />
      </SectionCard>

      <Dialog
        open={Boolean(vm.editingBook)}
        onOpenChange={(open) => !open && vm.setEditingBook(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ubah Data Draft</DialogTitle>
            <DialogDescription>
              Perbarui rincian naskah sebelum dipublikasikan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={vm.handleSaveEdit} className="space-y-4 pt-1">
            <AdminFormField
              label="Judul Karya"
              required
              requiredStyle="inline-asterisk"
            >
              <Input
                value={vm.formJudul}
                onChange={(e) => vm.setFormJudul(e.target.value)}
                required
              />
            </AdminFormField>

            <AdminFormField label="Penulis">
              <Input
                value={vm.formPenulis}
                onChange={(e) => vm.setFormPenulis(e.target.value)}
              />
            </AdminFormField>

            <div className="grid grid-cols-2 gap-3">
              <AdminFormField
                label="Kategori"
                required
                requiredStyle="inline-asterisk"
              >
                <Select
                  value={vm.formKategori}
                  onValueChange={(val) => vm.setFormKategori(val ?? "")}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {vm.categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.nama}>
                        {cat.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </AdminFormField>

              <AdminFormField
                label="Harga (Rp)"
                required
                requiredStyle="inline-asterisk"
              >
                <Input
                  type="number"
                  value={vm.formHarga}
                  onChange={(e) => vm.setFormHarga(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </AdminFormField>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => vm.setEditingBook(null)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Draft</Button>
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
        description="Pilih satu atau beberapa filter untuk mempersempit daftar produk draft."
        onApply={(filters) => {
          vm.applyPriceAndCategoryFilter(filters);
          toast.success("Filter produk draft berhasil diterapkan.");
        }}
        onReset={vm.resetPriceAndCategoryFilter}
      />
    </div>
  );
}
