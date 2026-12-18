"use client";

import Link from "next/link";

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
import { useAdminOrdersList } from "@/hooks/admin/use-admin-orders";
import {
  formatAdminOrderDate,
  formatAdminOrderTime,
  getAdminOrderBuyerName,
  getAdminOrderTotalQty,
} from "@/lib/admin/orders";
import { formatRupiah } from "@/lib/format";
import type { Order } from "@/lib/types";

const ORDER_COLUMNS: AdminTableColumn<Order>[] = [
  {
    key: "id",
    header: "No. Pesanan",
    sortKey: "id",
    cellClassName: "whitespace-nowrap font-normal",
    render: (order) => (
      <Link
        href={`/admin/orders/${order.orderNumber || order.id}`}
        title={order.orderNumber || order.id}
        className="block max-w-[115px] truncate font-mono text-xs font-normal text-foreground underline-offset-4 hover:underline"
      >
        {order.orderNumber || order.id}
      </Link>
    ),
  },
  {
    key: "tanggal",
    header: "Tanggal",
    sortKey: "tanggal",
    cellClassName: "whitespace-nowrap tabular-nums",
    render: (order) => (
      <div>
        <div className="font-normal text-foreground">
          {formatAdminOrderDate(order.createdAt)}
        </div>
        <div className="text-xs font-normal text-foreground">
          {formatAdminOrderTime(order.createdAt)}
        </div>
      </div>
    ),
  },
  {
    key: "pembeli",
    header: "Pembeli",
    sortKey: "pembeli",
    render: (order) => {
      const buyerName = getAdminOrderBuyerName(order);
      return (
        <div className="w-full max-w-[135px] min-w-0">
          <div
            className="truncate font-normal text-foreground"
            title={buyerName || undefined}
          >
            {buyerName || "—"}
          </div>
          <div
            className="truncate text-xs font-normal text-foreground"
            title={order.customerEmail || undefined}
          >
            {order.customerEmail || "—"}
          </div>
        </div>
      );
    },
  },
  {
    key: "produk",
    header: "Produk",
    render: (order) => (
      <div className="w-full max-w-[165px] min-w-0">
        <div
          className="truncate font-normal text-foreground"
          title={order.firstProductTitle}
        >
          {order.firstProductTitle ||
            `Produk #${order.items[0]?.bookId || "?"}`}
        </div>
        {(order.otherProductsCount ?? 0) > 0 && (
          <div className="truncate text-xs font-normal text-foreground">
            +{order.otherProductsCount} produk lainnya
          </div>
        )}
      </div>
    ),
  },
  {
    key: "jumlah",
    header: "Qty",
    sortKey: "jumlah",
    align: "center",
    numeric: true,
    headerClassName: "px-2",
    cellClassName: "px-2 font-normal text-foreground",
    render: (order) => getAdminOrderTotalQty(order),
  },
  {
    key: "total",
    header: "Total",
    sortKey: "total",
    align: "right",
    numeric: true,
    cellClassName: "whitespace-nowrap font-normal text-foreground",
    render: (order) => formatRupiah(order.total),
  },
  {
    key: "aksi",
    header: "Aksi",
    align: "right",
    cellClassName: "whitespace-nowrap",
    render: (order) => (
      <Link
        href={`/admin/orders/${order.orderNumber || order.id}`}
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "font-normal",
        })}
      >
        Detail
      </Link>
    ),
  },
];

export default function AdminPesananPage() {
  const vm = useAdminOrdersList();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pesanan"
        description="Pantau pembayaran dan pengiriman pesanan. Data berasal dari transaksi toko."
      />

      <SectionCard contentClassName="space-y-4">
        <AdminTableToolbar
          searchProps={{
            resetKey: vm.searchResetKey,
            initialValue: vm.searchQuery,
            placeholder: "Cari nomor, pembeli, email, atau produk...",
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
          title="Filter Pesanan"
          description="Saring daftar pesanan berdasarkan rentang tanggal pesanan."
          draftStartDate={vm.dateFilter.draftStartDate}
          draftEndDate={vm.dateFilter.draftEndDate}
          onDraftStartChange={vm.dateFilter.setDraftStartDate}
          onDraftEndChange={vm.dateFilter.setDraftEndDate}
          onReset={vm.handleResetFilter}
          onApply={vm.dateFilter.applyFilterModal}
        />

        <AdminDataTable
          columns={ORDER_COLUMNS}
          data={vm.paginatedOrders}
          rowKey={(order) => order.id}
          sortField={vm.sortField}
          sortDirection={vm.sortDirection}
          onSort={vm.handleSort}
          emptyMessage="Tidak ada pesanan yang sesuai dengan filter."
          className="[&_th]:px-2 [&_td]:px-2"
        />

        <AdminPagination
          showingCount={vm.paginatedOrders.length}
          totalCount={vm.totalFilteredCount}
          itemLabel="pesanan"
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
