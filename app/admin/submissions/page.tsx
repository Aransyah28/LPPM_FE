"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, MoreHorizontal, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { DebouncedSearchInput } from "@/components/admin/debounced-search-input";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  const [pageSize, setPageSize] = useState(8);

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

  const hasActiveFilter = Boolean(
    searchQuery.trim() ||
      statusFilter !== "all" ||
      startDate ||
      endDate ||
      sortField !== "tanggal" ||
      sortDirection !== "desc"
  );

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
      cellClassName: "max-w-[240px]",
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
            <p className="truncate text-xs font-normal text-muted-foreground">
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
      cellClassName: "whitespace-nowrap font-normal text-muted-foreground",
      render: (item) => item.kategori,
    },
    {
      key: "tanggal",
      header: "Tanggal",
      sortKey: "tanggal",
      cellClassName: "whitespace-nowrap font-normal tabular-nums text-muted-foreground",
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
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Lihat Detail
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="icon-sm" aria-label={`Aksi lain untuk ${item.judulKarya}`} />
                }
              >
                <MoreHorizontal className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem
                  render={
                    <Link href={`/admin/products/new?submission=${encodeURIComponent(code)}`} />
                  }
                >
                  Buat Produk
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-3 xl:grid-cols-[minmax(240px,1fr)_168px_168px_168px_auto]">
          <div className="md:col-span-3 xl:col-span-1">
            <label className="mb-1.5 block text-xs font-medium leading-4 text-muted-foreground">
              Pencarian
            </label>
            <DebouncedSearchInput
              key={searchResetKey}
              initialValue={searchQuery}
              placeholder="Cari nomor, judul karya, penulis, atau kategori..."
              onDebouncedChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium leading-4 text-muted-foreground">
              Status
            </label>
            <Select
              value={statusFilter}
              items={SUBMISSION_STATUS_LABELS}
              onValueChange={(val) => {
                setStatusFilter((val as "all" | PublishSubmissionStatus) ?? "all");
                setCurrentPage(1);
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

          <div>
            <span className="mb-1.5 block text-xs font-medium leading-4 text-muted-foreground">
              Dari Tanggal
            </span>
            <DatePicker
              value={startDate}
              maxDate={endDate || undefined}
              placeholder="Pilih tanggal"
              onChange={(val) => {
                setStartDate(val);
                setCurrentPage(1);
              }}
              className="w-full"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium leading-4 text-muted-foreground">
              Sampai Tanggal
            </span>
            <DatePicker
              value={endDate}
              minDate={startDate || undefined}
              placeholder="Pilih tanggal"
              align="end"
              onChange={(val) => {
                setEndDate(val);
                setCurrentPage(1);
              }}
              className="w-full"
            />
          </div>

          {hasActiveFilter && (
            <div className="md:col-span-3 md:justify-self-end xl:col-span-1 xl:justify-self-auto">
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilter}
                className="w-full md:w-auto"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>Reset</span>
              </Button>
            </div>
          )}
        </div>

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
