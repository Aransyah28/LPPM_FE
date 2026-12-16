"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, RotateCcw } from "lucide-react";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { DebouncedSearchInput } from "@/components/admin/debounced-search-input";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { SectionCard } from "@/components/ui/section-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatRupiah, isWithinLocalDateRange } from "@/lib/format";
import type { Order } from "@/lib/types";
import { useAdminStore } from "@/stores/admin-store";

const STATUS_GROUP: Record<string, string> = {
  menunggu_pembayaran: "menunggu_pembayaran",
  pending_payment: "menunggu_pembayaran",
  menunggu_pengiriman: "menunggu_pengiriman",
  paid: "menunggu_pengiriman",
  sedang_dikirim: "sedang_dikirim",
  selesai: "selesai",
  gagal: "gagal",
};

const ORDER_STATUS_RANK: Record<string, number> = {
  menunggu_pembayaran: 1,
  menunggu_pengiriman: 2,
  sedang_dikirim: 3,
  selesai: 4,
  gagal: 5,
};

const ORDER_STATUS_FILTER_LABELS: Record<string, string> = {
  all: "Semua Status",
  menunggu_pembayaran: "Menunggu Pembayaran",
  menunggu_pengiriman: "Menunggu Pengiriman",
  sedang_dikirim: "Sedang Dikirim",
  selesai: "Selesai",
  gagal: "Gagal",
};

type OrderSortField = "id" | "tanggal" | "pembeli" | "jumlah" | "total" | "status";

function formatOrderDate(isoStr: string) {
  const d = new Date(isoStr);
  const day = String(d.getDate()).padStart(2, "0");
  const months = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  return `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function formatOrderTime(isoStr: string) {
  const d = new Date(isoStr);
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m} WIB`;
}

function getBuyerName(order: Order): string {
  return order.customerName || order.address?.namaPenerima || "";
}

function getTotalQty(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.qty, 0);
}

export default function AdminPesananPage() {
  const orders = useAdminStore((state) => state.orders);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortField, setSortField] = useState<OrderSortField>("tanggal");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = orders.filter((order) => {
      if (q) {
        const matchId = order.id.toLowerCase().includes(q);
        const matchOrderNumber = (order.orderNumber || "").toLowerCase().includes(q);
        const matchName = getBuyerName(order).toLowerCase().includes(q);
        const matchEmail = (order.customerEmail || "").toLowerCase().includes(q);
        const matchProduct = (order.firstProductTitle || "").toLowerCase().includes(q);
        if (!matchId && !matchOrderNumber && !matchName && !matchEmail && !matchProduct) {
          return false;
        }
      }

      if (statusFilter !== "all") {
        const normalizedGroup = STATUS_GROUP[order.status.toLowerCase()] ?? order.status;
        if (normalizedGroup !== statusFilter) return false;
      }

      if (startDate || endDate) {
        const orderTs = new Date(order.createdAt).getTime();
        if (!isWithinLocalDateRange(orderTs, startDate, endDate)) {
          return false;
        }
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      let comparison = 0;

      if (sortField === "id") {
        const codeA = a.orderNumber || a.id;
        const codeB = b.orderNumber || b.id;
        comparison = codeA.localeCompare(codeB, "id", { numeric: true });
      } else if (sortField === "tanggal") {
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      } else if (sortField === "pembeli") {
        comparison = getBuyerName(a).localeCompare(getBuyerName(b), "id");
      } else if (sortField === "jumlah") {
        comparison = getTotalQty(a) - getTotalQty(b);
      } else if (sortField === "total") {
        comparison = a.total - b.total;
      } else if (sortField === "status") {
        const rankA = ORDER_STATUS_RANK[STATUS_GROUP[a.status.toLowerCase()] ?? a.status] ?? 99;
        const rankB = ORDER_STATUS_RANK[STATUS_GROUP[b.status.toLowerCase()] ?? b.status] ?? 99;
        comparison = rankA - rankB;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [orders, searchQuery, statusFilter, startDate, endDate, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleSort = (key: string) => {
    const field = key as OrderSortField;
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection(field === "tanggal" || field === "total" ? "desc" : "asc");
    }
    setCurrentPage(1);
  };

  const handleResetFilter = () => {
    setSearchQuery("");
    setSearchResetKey((k) => k + 1);
    setStatusFilter("all");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  };

  const hasActiveFilter = Boolean(
    searchQuery.trim() || statusFilter !== "all" || startDate || endDate
  );

  const columns: AdminTableColumn<Order>[] = [
    {
      key: "id",
      header: "No. Pesanan",
      sortKey: "id",
      cellClassName: "max-w-[130px] whitespace-nowrap font-normal",
      render: (order) => (
        <Link
          href={`/admin/orders/${order.orderNumber || order.id}`}
          title={order.id}
          className="font-mono text-xs font-normal text-foreground underline-offset-4 hover:underline"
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
          <div className="font-normal text-foreground">{formatOrderDate(order.createdAt)}</div>
          <div className="text-xs font-normal text-muted-foreground">{formatOrderTime(order.createdAt)}</div>
        </div>
      ),
    },
    {
      key: "pembeli",
      header: "Pembeli",
      sortKey: "pembeli",
      cellClassName: "max-w-[130px]",
      render: (order) => (
        <div className="min-w-0">
          <div className="truncate font-normal text-foreground" title={getBuyerName(order) || undefined}>
            {getBuyerName(order) || "—"}
          </div>
          <div className="truncate text-xs font-normal text-muted-foreground" title={order.customerEmail || undefined}>
            {order.customerEmail || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "produk",
      header: "Produk",
      cellClassName: "max-w-[140px]",
      render: (order) => (
        <div className="min-w-0">
          <div className="truncate font-normal text-foreground" title={order.firstProductTitle}>
            {order.firstProductTitle || `Produk #${order.items[0]?.bookId || "?"}`}
          </div>
          {(order.otherProductsCount ?? 0) > 0 && (
            <div className="text-xs font-normal text-muted-foreground">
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
      render: (order) => getTotalQty(order),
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
      key: "status",
      header: "Status",
      sortKey: "status",
      cellClassName: "whitespace-nowrap",
      render: (order) => <StatusBadge status={order.status} domain="order" />,
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (order) => (
        <Link
          href={`/admin/orders/${order.orderNumber || order.id}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Detail
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pesanan"
        description="Pantau pembayaran dan pengiriman pesanan. Data berasal dari transaksi toko."
        actions={
          <span className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-muted-foreground shadow-xs">
            <Eye className="size-3.5" aria-hidden="true" />
            <span>Mode pemantauan</span>
          </span>
        }
      />

      <SectionCard contentClassName="space-y-4">
        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-3 xl:grid-cols-[minmax(240px,1fr)_188px_168px_168px_auto]">
          <div className="md:col-span-3 xl:col-span-1">
            <label className="mb-1.5 block text-xs font-medium leading-4 text-muted-foreground">
              Pencarian
            </label>
            <DebouncedSearchInput
              key={searchResetKey}
              initialValue={searchQuery}
              placeholder="Cari nomor, pembeli, email, atau produk..."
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
              items={ORDER_STATUS_FILTER_LABELS}
              onValueChange={(val) => {
                setStatusFilter(val ?? "all");
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Semua Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="menunggu_pembayaran">Menunggu Pembayaran</SelectItem>
                <SelectItem value="menunggu_pengiriman">Menunggu Pengiriman</SelectItem>
                <SelectItem value="sedang_dikirim">Sedang Dikirim</SelectItem>
                <SelectItem value="selesai">Selesai</SelectItem>
                <SelectItem value="gagal">Gagal</SelectItem>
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
          data={paginatedOrders}
          rowKey={(order) => order.id}
          sortField={sortField}
          sortDirection={sortDirection}
          onSort={handleSort}
          emptyMessage="Tidak ada pesanan yang sesuai dengan filter."
          className="[&_th]:px-2 [&_td]:px-2"
        />

        <AdminPagination
          showingCount={paginatedOrders.length}
          totalCount={filteredOrders.length}
          itemLabel="pesanan"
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
