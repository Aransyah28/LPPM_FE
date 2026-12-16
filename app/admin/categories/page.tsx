"use client";

import { useMemo, useState } from "react";
import { CheckSquare, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { DebouncedSearchInput } from "@/components/admin/debounced-search-input";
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
import type { Category } from "@/lib/types";
import {
  addCategory,
  bulkDeleteCategories,
  deleteCategory,
  updateCategory,
  useAdminStore,
} from "@/stores/admin-store";

type CategorySortField = "nama" | "deskripsi";

export default function KelolaKategoriPage() {
  const categories = useAdminStore((state) => state.categories);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [sortField, setSortField] = useState<CategorySortField>("nama");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [namaKategori, setNamaKategori] = useState("");
  const [deskripsiKategori, setDeskripsiKategori] = useState("");
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);
  const [isSubmittingBulkDelete, setIsSubmittingBulkDelete] = useState(false);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = !q
      ? categories
      : categories.filter(
          (c) =>
            c.nama.toLowerCase().includes(q) ||
            c.deskripsi.toLowerCase().includes(q)
        );

    return [...filtered].sort((a, b) => {
      const valA = sortField === "nama" ? a.nama : a.deskripsi || "";
      const valB = sortField === "nama" ? b.nama : b.deskripsi || "";
      const cmp = valA.localeCompare(valB, "id");
      return sortDirection === "asc" ? cmp : -cmp;
    });
  }, [categories, searchQuery, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCategories = filteredCategories.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const validSelectedCategoryIds = useMemo(() => {
    const existingIds = new Set(categories.map((c) => c.id));
    return selectedCategoryIds.filter((id) => existingIds.has(id));
  }, [categories, selectedCategoryIds]);

  const selectedCategorySet = useMemo(
    () => new Set(validSelectedCategoryIds),
    [validSelectedCategoryIds]
  );

  const visibleCategoryIds = useMemo(
    () => paginatedCategories.map((c) => c.id),
    [paginatedCategories]
  );
  const allVisibleSelected =
    visibleCategoryIds.length > 0 && visibleCategoryIds.every((id) => selectedCategorySet.has(id));
  const someVisibleSelected =
    visibleCategoryIds.some((id) => selectedCategorySet.has(id)) && !allVisibleSelected;

  const toggleCategorySelection = (categoryId: string, checked: boolean) => {
    setSelectedCategoryIds((prev) =>
      checked
        ? prev.includes(categoryId)
          ? prev
          : [...prev, categoryId]
        : prev.filter((id) => id !== categoryId)
    );
  };

  const toggleAllVisibleCategories = (checked: boolean) => {
    setSelectedCategoryIds((prev) => {
      if (checked) {
        return [...new Set([...prev, ...visibleCategoryIds])];
      }
      const visibleSet = new Set(visibleCategoryIds);
      return prev.filter((id) => !visibleSet.has(id));
    });
  };

  const handleToggleSelectMode = () => {
    setIsSelectMode((prev) => {
      if (prev) setSelectedCategoryIds([]);
      return !prev;
    });
  };

  const handleConfirmBulkDelete = async () => {
    if (isSubmittingBulkDelete || validSelectedCategoryIds.length === 0) return;
    setIsSubmittingBulkDelete(true);
    try {
      const res = await bulkDeleteCategories(validSelectedCategoryIds);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
      setIsBulkDeleteConfirmOpen(false);
      setSelectedCategoryIds([]);
      setIsSelectMode(false);
    } finally {
      setIsSubmittingBulkDelete(false);
    }
  };

  const handleSort = (key: string) => {
    const field = key as CategorySortField;
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
    setCurrentPage(1);
  };

  const handleOpenAddModal = () => {
    setEditingCategory(null);
    setNamaKategori("");
    setDeskripsiKategori("");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (cat: Category) => {
    setEditingCategory(cat);
    setNamaKategori(cat.nama);
    setDeskripsiKategori(cat.deskripsi);
    setIsModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaKategori.trim()) {
      toast.error("Nama kategori wajib diisi.");
      return;
    }

    if (editingCategory) {
      const res = await updateCategory(editingCategory.id, {
        nama: namaKategori.trim(),
        deskripsi: deskripsiKategori.trim(),
      });
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    } else {
      const res = await addCategory({
        nama: namaKategori.trim(),
        deskripsi: deskripsiKategori.trim(),
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      toast.success(res.message);
    }

    setIsModalOpen(false);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCategory) return;
    const res = await deleteCategory(deletingCategory.id);
    if (!res.ok) {
      toast.error(res.message);
    } else {
      toast.success(res.message);
    }
    setDeletingCategory(null);
  };

  const baseColumns: AdminTableColumn<Category>[] = [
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
            onClick={() => handleOpenEditModal(cat)}
          >
            Ubah
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="font-normal"
            onClick={() => setDeletingCategory(cat)}
          >
            Hapus
          </Button>
        </div>
      ),
    },
  ];

  const columns: AdminTableColumn<Category>[] = isSelectMode
    ? [
        {
          key: "select",
          header: (
            <Checkbox
              checked={allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false}
              onCheckedChange={toggleAllVisibleCategories}
              aria-label="Pilih semua kategori pada halaman ini"
            />
          ),
          headerClassName: "w-10",
          cellClassName: "w-10",
          render: (cat) => (
            <Checkbox
              checked={selectedCategorySet.has(cat.id)}
              onCheckedChange={(checked) => toggleCategorySelection(cat.id, checked)}
              aria-label={`Pilih kategori ${cat.nama}`}
            />
          ),
        },
        ...baseColumns,
      ]
    : baseColumns;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Kelola Kategori"
        description="Kelola master kategori yang digunakan pada seluruh produk UPNVJ Press."
        actions={
          <Button type="button" onClick={handleOpenAddModal}>
            <Plus className="size-4" aria-hidden="true" />
            <span>Tambah Kategori</span>
          </Button>
        }
      />

      <SectionCard contentClassName="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <DebouncedSearchInput
              key={searchResetKey}
              initialValue={searchQuery}
              placeholder="Cari nama atau deskripsi kategori..."
              onDebouncedChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
              containerClassName="w-72 lg:w-80"
            />
            {searchQuery.trim() && (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => {
                  setSearchQuery("");
                  setSearchResetKey((k) => k + 1);
                  setCurrentPage(1);
                }}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>Reset</span>
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isSelectMode && validSelectedCategoryIds.length > 0 && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => setIsBulkDeleteConfirmOpen(true)}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                <span>Hapus Terpilih ({validSelectedCategoryIds.length})</span>
              </Button>
            )}
            <Button
              type="button"
              variant={isSelectMode ? "secondary" : "outline"}
              onClick={handleToggleSelectMode}
            >
              <CheckSquare className="size-4" aria-hidden="true" />
              <span>{isSelectMode ? "Batal Pilih" : "Pilih Banyak"}</span>
            </Button>
          </div>
        </div>

        <AdminDataTable
          columns={columns}
          data={paginatedCategories}
          rowKey={(cat) => cat.id}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
          emptyMessage="Tidak ada kategori yang sesuai dengan pencarian."
        />

        <AdminPagination
          showingCount={paginatedCategories.length}
          totalCount={filteredCategories.length}
          itemLabel="kategori"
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

      {/* Modal Tambah / Edit Kategori */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Ubah Kategori" : "Tambah Kategori Baru"}
            </DialogTitle>
            <DialogDescription>
              Kategori ini akan digunakan sebagai pengelompokan karya publikasi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveCategory} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Nama Kategori *</label>
              <Input
                placeholder="Contoh: Hukum, Sains, Bisnis..."
                value={namaKategori}
                onChange={(e) => setNamaKategori(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Deskripsi</label>
              <Input
                placeholder="Penjelasan singkat mengenai kategori ini..."
                value={deskripsiKategori}
                onChange={(e) => setDeskripsiKategori(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Alert Dialog Konfirmasi Hapus Kategori */}
      <AlertDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => !open && setDeletingCategory(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Kategori?</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus kategori &quot;{deletingCategory?.nama}&quot;?
              Kategori yang sedang digunakan oleh buku di katalog tidak dapat dihapus demi
              konsistensi data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Alert Dialog Konfirmasi Hapus Massal Kategori */}
      <AlertDialog
        open={isBulkDeleteConfirmOpen}
        onOpenChange={(open) => !open && setIsBulkDeleteConfirmOpen(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus {validSelectedCategoryIds.length} Kategori Terpilih?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus {validSelectedCategoryIds.length} kategori yang dipilih secara permanen. Jika salah satu kategori masih digunakan oleh produk katalog, penghapusan massal akan dibatalkan demi konsistensi data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmittingBulkDelete}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmBulkDelete()}
              disabled={isSubmittingBulkDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {isSubmittingBulkDelete ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
