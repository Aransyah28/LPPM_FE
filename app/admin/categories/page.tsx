"use client";

import { Plus, Trash2 } from "lucide-react";

import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/components/admin/admin-data-table";
import { AdminFormField } from "@/components/admin/admin-form-field";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import {
  AdminSelectionBar,
  createSelectionColumn,
} from "@/components/admin/admin-selection-bar";
import { AdminTableToolbar } from "@/components/admin/admin-table-toolbar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { useAdminCategories } from "@/hooks/admin/use-admin-categories";
import type { Category } from "@/lib/types";

export default function KelolaKategoriPage() {
  const vm = useAdminCategories();

  const columns: AdminTableColumn<Category>[] = [
    createSelectionColumn<Category>({
      visibleIds: vm.visibleCategoryIds,
      selectedSet: vm.selectedCategorySet,
      getRowId: (cat) => cat.id,
      getRowLabel: (cat) => `Pilih kategori ${cat.nama}`,
      selectAllLabel: "Pilih semua kategori pada halaman ini",
      onToggleRow: vm.toggleCategorySelection,
      onToggleVisible: vm.toggleAllVisibleCategories,
    }),
    {
      key: "nama",
      header: "Nama Kategori",
      sortKey: "nama",
      headerClassName: "w-1/4",
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (cat) => cat.nama,
    },
    {
      key: "deskripsi",
      header: "Deskripsi",
      sortKey: "deskripsi",
      headerClassName: "w-1/2",
      cellClassName: "font-normal text-foreground",
      render: (cat) => cat.deskripsi || "—",
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      headerClassName: "w-1/4",
      cellClassName: "whitespace-nowrap",
      render: (cat) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="font-normal"
            onClick={() => vm.handleOpenEditModal(cat)}
          >
            Ubah
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="font-normal"
            onClick={() => vm.setDeletingCategory(cat)}
          >
            Hapus
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Kelola Kategori"
        description="Kelola master kategori yang digunakan pada seluruh produk UPNVJ Press."
        actions={
          <Button type="button" onClick={vm.handleOpenAddModal}>
            <Plus className="size-4" aria-hidden="true" />
            <span>Tambah Kategori</span>
          </Button>
        }
      />

      <SectionCard contentClassName="space-y-4">
        <AdminTableToolbar
          className="gap-4"
          searchProps={{
            resetKey: vm.searchResetKey,
            initialValue: vm.searchQuery,
            placeholder: "Cari nama atau deskripsi kategori...",
            onDebouncedChange: vm.handleSearchChange,
          }}
          showReset={Boolean(vm.searchQuery.trim())}
          onReset={vm.handleResetSearch}
        />

        <AdminSelectionBar
          selectedCount={vm.validSelectedCategoryIds.length}
          itemLabel="kategori"
          onClear={vm.clearSelection}
        >
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => vm.setIsBulkDeleteConfirmOpen(true)}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            <span>Hapus Terpilih</span>
          </Button>
        </AdminSelectionBar>

        <AdminDataTable
          columns={columns}
          data={vm.paginatedCategories}
          rowKey={(cat) => cat.id}
          sortField={vm.sortField}
          sortDirection={vm.sortDirection}
          onSort={vm.handleSort}
          emptyMessage="Tidak ada kategori yang sesuai dengan pencarian."
        />

        <AdminPagination
          showingCount={vm.paginatedCategories.length}
          totalCount={vm.totalFilteredCount}
          itemLabel="kategori"
          currentPage={vm.currentPage}
          totalPages={vm.totalPages}
          pageSize={vm.pageSize}
          onPageChange={vm.setCurrentPage}
          onPageSizeChange={vm.handlePageSizeChange}
        />
      </SectionCard>

      <Dialog open={vm.isModalOpen} onOpenChange={vm.setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {vm.editingCategory ? "Ubah Kategori" : "Tambah Kategori Baru"}
            </DialogTitle>
            <DialogDescription>
              Kategori ini akan digunakan sebagai pengelompokan karya publikasi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={vm.handleSaveCategory} className="space-y-4 pt-1">
            <AdminFormField
              label="Nama Kategori"
              required
              requiredStyle="inline-asterisk"
            >
              <Input
                placeholder="Contoh: Hukum, Sains, Bisnis..."
                value={vm.namaKategori}
                onChange={(e) => vm.setNamaKategori(e.target.value)}
                required
              />
            </AdminFormField>

            <AdminFormField label="Deskripsi">
              <Input
                placeholder="Penjelasan singkat mengenai kategori ini..."
                value={vm.deskripsiKategori}
                onChange={(e) => vm.setDeskripsiKategori(e.target.value)}
              />
            </AdminFormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => vm.setIsModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(vm.deletingCategory)}
        onOpenChange={(open) => !open && vm.setDeletingCategory(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Kategori?</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus kategori &quot;
              {vm.deletingCategory?.nama}&quot;? Kategori yang sedang digunakan
              oleh buku di katalog tidak dapat dihapus demi konsistensi data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={vm.handleConfirmDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={vm.isBulkDeleteConfirmOpen}
        onOpenChange={(open) => !open && vm.setIsBulkDeleteConfirmOpen(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus {vm.validSelectedCategoryIds.length} Kategori Terpilih?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus {vm.validSelectedCategoryIds.length}{" "}
              kategori yang dipilih secara permanen. Jika salah satu kategori
              masih digunakan oleh produk katalog, penghapusan massal akan
              dibatalkan demi konsistensi data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={vm.isSubmittingBulkDelete}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void vm.handleConfirmBulkDelete()}
              disabled={vm.isSubmittingBulkDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {vm.isSubmittingBulkDelete ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
