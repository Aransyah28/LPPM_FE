"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Filter, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { DebouncedSearchInput } from "@/components/admin/debounced-search-input";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SectionCard } from "@/components/ui/section-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatAuthors, isWithinLocalDateRange, parseFlexibleDate } from "@/lib/format";
import type { PublishSubmission, PublishSubmissionStatus } from "@/lib/types";
import {
  loadAdminPage,
  subscribeAdminSubmissionStream,
  useAdminStore,
} from "@/stores/admin-store";

type SubmissionSortField = "kode" | "judul" | "kategori" | "tanggal" | "status";

const SUBMISSION_STATUS_RANK: Record<PublishSubmissionStatus, number> = {
  menunggu: 1,
  diproses: 2,
  selesai: 3,
};

const SUBMISSION_STATUS_LABELS: Record<"all" | PublishSubmissionStatus, string> = {
  all: "Semua Status",
  menunggu: "Diterima",
  diproses: "Diproses",
  selesai: "Selesai",
};

export default function PengajuanPublishPage() {
  const submissions = useAdminStore((state) => state.submissions);

  useEffect(() => {
    const refreshController = new AbortController();
    const triggerRefresh = () => {
      void loadAdminPage("/admin/submissions", refreshController.signal, true).catch(() => {});
    };

    const unsubscribe = subscribeAdminSubmissionStream((event) => {
      toast.success(`Pengajuan baru masuk: ${event.kode} — ${event.judulKarya}`);
      triggerRefresh();
    });

    const handleVisibleOrFocus = () => {
      if (document.visibilityState === "visible") {
        triggerRefresh();
      }
    };

    window.addEventListener("focus", handleVisibleOrFocus);
    document.addEventListener("visibilitychange", handleVisibleOrFocus);
    const interval = setInterval(handleVisibleOrFocus, 30_000);

    return () => {
      refreshController.abort();
      unsubscribe();
      window.removeEventListener("focus", handleVisibleOrFocus);
      document.removeEventListener("visibilitychange", handleVisibleOrFocus);
      clearInterval(interval);
    };
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState<"all" | PublishSubmissionStatus>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortField, setSortField] = useState<SubmissionSortField>("tanggal");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [draftStatusFilter, setDraftStatusFilter] = useState<"all" | PublishSubmissionStatus>("all");
  const [draftStartDate, setDraftStartDate] = useState("");
  const [draftEndDate, setDraftEndDate] = useState("");

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = submissions.filter((item) => {
      if (q) {
        const matchQuery =
          (item.kode || item.id).toLowerCase().includes(q) ||
          item.judulKarya.toLowerCase().includes(q) ||
          item.kategori.toLowerCase().includes(q) ||
          (item.penulis || "").toLowerCase().includes(q);
        if (!matchQuery) return false;
      }

      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }

      if (startDate || endDate) {
        const itemTime = parseFlexibleDate(item.createdAt, item.tanggalPengajuan);
        if (!isWithinLocalDateRange(itemTime, startDate, endDate)) {
          return false;
        }
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      let comparison = 0;

      if (sortField === "kode") {
        comparison = (a.kode || a.id).localeCompare(b.kode || b.id, "id", { numeric: true });
      } else if (sortField === "judul") {
        comparison = a.judulKarya.localeCompare(b.judulKarya, "id");
      } else if (sortField === "kategori") {
        comparison = a.kategori.localeCompare(b.kategori, "id");
      } else if (sortField === "tanggal") {
        const tsA = parseFlexibleDate(a.createdAt, a.tanggalPengajuan);
        const tsB = parseFlexibleDate(b.createdAt, b.tanggalPengajuan);
        comparison = tsA - tsB;
      } else if (sortField === "status") {
        comparison = SUBMISSION_STATUS_RANK[a.status] - SUBMISSION_STATUS_RANK[b.status];
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [submissions, searchQuery, statusFilter, startDate, endDate, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredSubmissions.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSubmissions = filteredSubmissions.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleSort = (key: string) => {
    const field = key as SubmissionSortField;
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection(field === "tanggal" ? "desc" : "asc");
    }
    setCurrentPage(1);
  };

  const handleResetFilter = () => {
    setSearchQuery("");
    setSearchResetKey((k) => k + 1);
    setStatusFilter("all");
    setStartDate("");
    setEndDate("");
    setSortField("tanggal");
    setSortDirection("desc");
    setCurrentPage(1);
  };

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) + (startDate ? 1 : 0) + (endDate ? 1 : 0);

  const hasActiveFilter = Boolean(
    searchQuery.trim() ||
      activeFilterCount > 0 ||
      sortField !== "tanggal" ||
      sortDirection !== "desc"
  );

  const handleOpenFilterModal = () => {
    setDraftStatusFilter(statusFilter);
    setDraftStartDate(startDate);
    setDraftEndDate(endDate);
    setIsFilterModalOpen(true);
  };

  const handleApplyFilterModal = () => {
    setStatusFilter(draftStatusFilter);
    setStartDate(draftStartDate);
    setEndDate(draftEndDate);
    setCurrentPage(1);
    setIsFilterModalOpen(false);
  };

  const columns: AdminTableColumn<PublishSubmission>[] = [
    {
      key: "kode",
      header: "Nomor",
      sortKey: "kode",
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (item) => item.kode || item.id,
    },
    {
      key: "judul",
      header: "Judul Karya",
      sortKey: "judul",
      cellClassName: "max-w-[190px]",
      render: (item) => (
        <div className="min-w-0">
          <Link
            href={`/admin/submissions/${item.kode || item.id}`}
            className="block truncate font-normal text-foreground hover:underline"
            title={item.judulKarya}
          >
            {item.judulKarya}
          </Link>
          {(item.daftarPenulis?.length || item.penulis) && (
            <p className="truncate text-xs font-normal text-foreground">
              {formatAuthors(item.daftarPenulis, item.penulis)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "kategori",
      header: "Kategori",
      sortKey: "kategori",
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (item) => item.kategori,
    },
    {
      key: "tanggal",
      header: "Tanggal",
      sortKey: "tanggal",
      cellClassName: "whitespace-nowrap font-normal tabular-nums text-foreground",
      render: (item) => item.tanggalPengajuan,
    },
    {
      key: "status",
      header: "Status",
      sortKey: "status",
      cellClassName: "whitespace-nowrap",
      render: (item) => <StatusBadge status={item.status} domain="submission" />,
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (item) => {
        const code = item.kode || item.id;
        return (
          <div className="inline-flex items-center justify-end gap-1.5">
            <Link
              href={`/admin/submissions/${code}`}
              className={buttonVariants({ variant: "outline", size: "sm", className: "font-normal" })}
            >
              Lihat Detail
            </Link>
            <Link
              href={`/admin/products/new?submission=${encodeURIComponent(code)}`}
              className={buttonVariants({ variant: "secondary", size: "sm", className: "font-normal" })}
            >
              Buat Produk
            </Link>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pengajuan Publish"
        description="Daftar pengajuan publish dari formulir publik. Data diperbarui otomatis ketika ada pengajuan baru."
        actions={
          <Link
            href="/submissions"
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            <span>Buka Formulir Publik</span>
          </Link>
        }
      />

      <SectionCard contentClassName="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <DebouncedSearchInput
              key={searchResetKey}
              initialValue={searchQuery}
              placeholder="Cari nomor, judul karya, penulis, atau kategori..."
              onDebouncedChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
              containerClassName="w-72 lg:w-80"
            />

            <Button
              type="button"
              variant="outline"
              onClick={handleOpenFilterModal}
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
                onClick={handleResetFilter}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>Reset</span>
              </Button>
            )}
          </div>
        </div>

        <Dialog open={isFilterModalOpen} onOpenChange={setIsFilterModalOpen}>
          <DialogContent className="sm:max-w-[440px]">
            <DialogHeader>
              <DialogTitle>Filter Pengajuan</DialogTitle>
              <DialogDescription>
                Saring daftar pengajuan berdasarkan status dan rentang tanggal pengajuan.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">
                  Status
                </label>
                <Select
                  value={draftStatusFilter}
                  items={SUBMISSION_STATUS_LABELS}
                  onValueChange={(val) => {
                    setDraftStatusFilter((val as "all" | PublishSubmissionStatus) ?? "all");
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Semua Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Status</SelectItem>
                    <SelectItem value="menunggu">Diterima</SelectItem>
                    <SelectItem value="diproses">Diproses</SelectItem>
                    <SelectItem value="selesai">Selesai</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <span className="block text-sm font-medium text-foreground">
                    Dari Tanggal
                  </span>
                  <DatePicker
                    value={draftStartDate}
                    maxDate={draftEndDate || undefined}
                    placeholder="Pilih tanggal"
                    onChange={setDraftStartDate}
                    className="w-full"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-sm font-medium text-foreground">
                    Sampai Tanggal
                  </span>
                  <DatePicker
                    value={draftEndDate}
                    minDate={draftStartDate || undefined}
                    placeholder="Pilih tanggal"
                    align="end"
                    onChange={setDraftEndDate}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="mt-2 flex items-center justify-between gap-2 pt-2 sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  handleResetFilter();
                  setIsFilterModalOpen(false);
                }}
              >
                Reset Filter
              </Button>
              <Button type="button" onClick={handleApplyFilterModal}>
                Tampilkan Hasil
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AdminDataTable
          columns={columns}
          data={paginatedSubmissions}
          rowKey={(item) => item.id}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
          emptyMessage="Tidak ada data pengajuan yang sesuai dengan filter."
          className="[&_th]:px-2 [&_td]:px-2"
        />

        <AdminPagination
          showingCount={paginatedSubmissions.length}
          totalCount={filteredSubmissions.length}
          itemLabel="pengajuan"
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
    </div>
  );
}
