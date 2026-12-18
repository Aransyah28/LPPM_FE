"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";

import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { AdminTableToolbar } from "@/components/admin/admin-table-toolbar";
import { DateRangeFilterDialog } from "@/components/admin/date-range-filter-dialog";
import { buttonVariants } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/section-card";
import { useAdminSubmissionsList } from "@/hooks/admin/use-admin-submissions";
import { formatAuthors } from "@/lib/format";
import type { PublishSubmission } from "@/lib/types";

const SUBMISSION_COLUMNS: AdminTableColumn<PublishSubmission>[] = [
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
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "font-normal",
            })}
          >
            Lihat Detail
          </Link>
          <Link
            href={`/admin/products/new?submission=${encodeURIComponent(code)}`}
            className={buttonVariants({
              variant: "default",
              size: "sm",
              className: "font-normal",
            })}
          >
            Buat Produk
          </Link>
        </div>
      );
    },
  },
];

export default function PengajuanPublishPage() {
  const vm = useAdminSubmissionsList();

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
        <AdminTableToolbar
          searchProps={{
            resetKey: vm.searchResetKey,
            initialValue: vm.searchQuery,
            placeholder: "Cari nomor, judul karya, penulis, atau kategori...",
            onDebouncedChange: vm.handleSearchChange,
          }}
          filterButton={{
            onClick: vm.dateFilter.openFilterModal,
            activeCount: vm.dateFilter.activeFilterCount,
          }}
          showReset={vm.hasActiveFilter}
          onReset={vm.handleResetFilter}
        />

        <DateRangeFilterDialog
          open={vm.dateFilter.isFilterModalOpen}
          onOpenChange={vm.dateFilter.setIsFilterModalOpen}
          title="Filter Pengajuan"
          description="Saring daftar pengajuan berdasarkan rentang tanggal pengajuan."
          draftStartDate={vm.dateFilter.draftStartDate}
          draftEndDate={vm.dateFilter.draftEndDate}
          onDraftStartChange={vm.dateFilter.setDraftStartDate}
          onDraftEndChange={vm.dateFilter.setDraftEndDate}
          onReset={vm.handleResetFilter}
          onApply={vm.dateFilter.applyFilterModal}
        />

        <AdminDataTable
          columns={SUBMISSION_COLUMNS}
          data={vm.paginatedSubmissions}
          rowKey={(item) => item.id}
          sortField={vm.sortField}
          sortDirection={vm.sortDirection}
          onSort={vm.handleSort}
          emptyMessage="Tidak ada data pengajuan yang sesuai dengan filter."
          className="[&_th]:px-2 [&_td]:px-2"
        />

        <AdminPagination
          showingCount={vm.paginatedSubmissions.length}
          totalCount={vm.totalFilteredCount}
          itemLabel="pengajuan"
          currentPage={vm.currentPage}
          totalPages={vm.totalPages}
          pageSize={vm.pageSize}
          onPageChange={vm.setCurrentPage}
          onPageSizeChange={vm.handlePageSizeChange}
        />
      </SectionCard>
    </div>
  );
}
