"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RotateCcw, Search } from "lucide-react";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { InputWithIcon } from "@/components/ui/input";
import { SectionCard } from "@/components/ui/section-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { isWithinLocalDateRange, parseFlexibleDate } from "@/lib/format";
import type { PublishSubmission, PublishSubmissionStatus } from "@/lib/types";
import { useAdminStore } from "@/stores/admin-store";

const ITEMS_PER_PAGE = 8;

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

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | PublishSubmissionStatus>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortField, setSortField] = useState<SubmissionSortField>("tanggal");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);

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

  const totalPages = Math.max(1, Math.ceil(filteredSubmissions.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSubmissions = filteredSubmissions.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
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
    setStatusFilter("all");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  };

  const hasActiveFilter = Boolean(
    searchQuery.trim() || statusFilter !== "all" || startDate || endDate
  );

  const columns: AdminTableColumn<PublishSubmission>[] = [
    {
      key: "kode",
      header: "Nomor Pengajuan",
      sortKey: "kode",
      cellClassName: "whitespace-nowrap font-medium text-slate-900",
      render: (item) => item.kode || item.id,
    },
    {
      key: "judul",
      header: "Judul Karya",
      sortKey: "judul",
      cellClassName: "max-w-sm",
      render: (item) => (
        <div className="space-y-0.5">
          <p className="truncate font-medium text-slate-900" title={item.judulKarya}>
            {item.judulKarya}
          </p>
          {item.penulis && (
            <p className="truncate text-xs font-normal text-slate-600">{item.penulis}</p>
          )}
        </div>
      ),
    },
    {
      key: "kategori",
      header: "Kategori",
      sortKey: "kategori",
      cellClassName: "whitespace-nowrap font-normal text-slate-700",
      render: (item) => item.kategori,
    },
    {
      key: "tanggal",
      header: "Tanggal Pengajuan",
      sortKey: "tanggal",
      cellClassName: "whitespace-nowrap font-normal tabular-nums text-slate-700",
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
      render: (item) => (
        <div className="inline-flex items-center gap-2">
          <Link
            href={`/admin/pengajuan/${item.id}`}
            className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Lihat Detail
          </Link>
          <Link
            href={`/admin/produk/buat?fromSubmission=${item.id}`}
            className="inline-flex h-8 items-center rounded-md bg-blue-600 px-3 text-xs font-medium text-white transition-colors hover:bg-blue-700"
          >
            Buat Produk
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pengajuan Publish"
        description="Daftar pengajuan publish yang diterima dari tim LPPM. Periksa informasi dan aset pengajuan sebelum membuat produk di katalog."
      />

      <SectionCard>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-[260px] flex-1 max-w-sm">
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Pencarian
            </label>
            <InputWithIcon
              icon={Search}
              type="text"
              placeholder="Cari nomor, judul karya, penulis, atau kategori..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Status</label>
              <Select
                value={statusFilter}
                items={SUBMISSION_STATUS_LABELS}
                onValueChange={(val) => {
                  setStatusFilter((val as "all" | PublishSubmissionStatus) ?? "all");
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-40 border-slate-300 bg-white text-xs font-medium text-slate-800">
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

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">Dari Tanggal</span>
              <DatePicker
                value={startDate}
                maxDate={endDate || undefined}
                placeholder="Pilih tanggal"
                onChange={(val) => {
                  setStartDate(val);
                  setCurrentPage(1);
                }}
                className="w-40"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">Sampai Tanggal</span>
              <DatePicker
                value={endDate}
                minDate={startDate || undefined}
                placeholder="Pilih tanggal"
                align="end"
                onChange={(val) => {
                  setEndDate(val);
                  setCurrentPage(1);
                }}
                className="w-40"
              />
            </div>

            {hasActiveFilter && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilter}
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
          data={paginatedSubmissions}
          rowKey={(item) => item.id}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
          emptyMessage="Tidak ada data pengajuan yang sesuai dengan filter."
          striped
        />

        <AdminPagination
          showingCount={paginatedSubmissions.length}
          totalCount={filteredSubmissions.length}
          itemLabel="pengajuan"
          currentPage={safePage}
          totalPages={totalPages}
          pageSize={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </SectionCard>
    </div>
  );
}
