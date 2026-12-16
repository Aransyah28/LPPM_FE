"use client";

import { useMemo, useState } from "react";
import { Plus, RotateCcw } from "lucide-react";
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
  deleteCategory,
  updateCategory,
  useAdminStore,
} from "@/stores/admin-store";

const ITEMS_PER_PAGE = 10;

type CategorySortField = "nama" | "deskripsi";

export default function KelolaKategoriPage() {
  const categories = useAdminStore((state) => state.categories);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [sortField, setSortField] = useState<CategorySortField>("nama");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [namaKategori, setNamaKategori] = useState("");
  const [deskripsiKategori, setDeskripsiKategori] = useState("");
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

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

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCategories = filteredCategories.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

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

  const columns: AdminTableColumn<Category>[] = [
    {
      key: "nama",
      header: "Nama Kategori",
      sortKey: "nama",
      headerClassName: "w-1/4",
      cellClassName: "whitespace-nowrap font-medium text-slate-900",
      render: (cat) => cat.nama,
    },
    {
      key: "deskripsi",
      header: "Deskripsi",
      sortKey: "deskripsi",
      headerClassName: "w-1/2",
      cellClassName: "font-normal text-slate-700",
      render: (cat) => cat.deskripsi || "—",
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      headerClassName: "w-1/4",
      cellClassName: "whitespace-nowrap",
      render: (cat) => (
        <div className="inline-flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleOpenEditModal(cat)}
            className="h-8 border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Ubah
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDeletingCategory(cat)}
            className="h-8 border-slate-300 px-3 text-xs font-medium text-rose-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800"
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
          <Button
            type="button"
            onClick={handleOpenAddModal}
            className="h-10 rounded-md bg-blue-600 px-4 text-xs font-medium text-white shadow-xs hover:bg-blue-700"
          >
            <Plus className="mr-1.5 size-4" />
            Tambah Kategori
          </Button>
        }
      />

      <SectionCard>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <DebouncedSearchInput
              key={searchResetKey}
              initialValue={searchQuery}
              placeholder="Cari nama atau deskripsi kategori..."
              onDebouncedChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
              containerClassName="w-80 lg:w-96"
              className="h-10 text-sm"
            />
            {searchQuery.trim() && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setSearchResetKey((k) => k + 1);
                  setCurrentPage(1);
                }}
                className="h-10 border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                <RotateCcw className="mr-1.5 size-3.5" />
                Reset
              </Button>
            )}
          </div>

          <div className="text-xs font-normal tabular-nums text-slate-700">
            <span className="font-medium text-slate-900">{filteredCategories.length}</span> kategori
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
          striped
        />

        <AdminPagination
          showingCount={paginatedCategories.length}
          totalCount={filteredCategories.length}
          itemLabel="kategori"
          currentPage={safePage}
          totalPages={totalPages}
          pageSize={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </SectionCard>

      {/* Modal Tambah / Edit Kategori */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="rounded-xl p-6 md:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-medium leading-6 text-slate-900">
              {editingCategory ? "Ubah Kategori" : "Tambah Kategori Baru"}
            </DialogTitle>
            <DialogDescription className="text-xs font-normal leading-5 text-slate-600">
              Kategori ini akan digunakan sebagai pengelompokan karya publikasi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveCategory} className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <label className="font-medium text-slate-800">Nama Kategori *</label>
              <Input
                placeholder="Contoh: Hukum, Sains, Bisnis..."
                value={namaKategori}
                onChange={(e) => setNamaKategori(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-medium text-slate-800">Deskripsi</label>
              <Input
                placeholder="Penjelasan singkat mengenai kategori ini..."
                value={deskripsiKategori}
                onChange={(e) => setDeskripsiKategori(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setIsModalOpen(false)}
                className="border-slate-300 text-xs font-medium text-slate-700"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="md"
                className="bg-blue-600 text-xs font-medium text-white hover:bg-blue-700"
              >
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Alert Dialog Konfirmasi Hapus Kategori */}
      <AlertDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => !open && setDeletingCategory(null)}
      >
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-medium text-slate-900">
              Hapus Kategori?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs font-normal leading-5 text-slate-600">
              Apakah Anda yakin ingin menghapus kategori &quot;{deletingCategory?.nama}&quot;?
              Kategori yang sedang digunakan oleh buku di katalog tidak dapat dihapus demi
              konsistensi data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs font-medium">Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-rose-600 text-xs font-medium text-white hover:bg-rose-700"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
