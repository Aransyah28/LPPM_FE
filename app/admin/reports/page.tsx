"use client";

import Link from "next/link";
import { BarChart2, Check, ShoppingCart, TrendingUp } from "lucide-react";

import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { AdminTableToolbar } from "@/components/admin/admin-table-toolbar";
import {
  OrderVolumeTrendChart,
  SalesValueTrendChart,
} from "@/components/admin/analytics-charts";
import { BookPriceCell } from "@/components/admin/book-price-cell";
import { KpiStatCard } from "@/components/admin/kpi-stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { BookCover } from "@/components/shared/book-cover";
import { Button, buttonVariants } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/section-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAdminReports } from "@/hooks/admin/use-admin-reports";
import {
  ALL_ORDER_STATUSES,
  formatCurrency,
  formatOrderDateParts,
  formatPctId,
  type CategoryPerformanceRow,
  type ProductPerformanceRow,
  type ReportCatalogProduct,
} from "@/lib/admin/report-utils";
import {
  REPORT_PRODUCT_SORT_ITEMS,
  type ReportOrderRecord,
} from "@/lib/admin/reports-page";
import { ReportPeriodPopover } from "./report-period-popover";
import { ReportProductModal } from "./report-product-modal";

function buildReportProductColumns(
  products: ReportCatalogProduct[],
  onSelectProduct: (row: ProductPerformanceRow) => void,
): AdminTableColumn<ProductPerformanceRow>[] {
  return [
    {
      key: "product",
      header: "Produk",
      sortKey: "title",
      render: (row) => (
        <div className="flex w-full max-w-[185px] min-w-0 items-center gap-2.5">
          <div className="relative size-9 shrink-0 overflow-hidden rounded border border-border bg-muted">
            <BookCover
              src={row.cover}
              alt={row.title}
              fill
              sizes="36px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onSelectProduct(row)}
              title={row.title}
              className="line-clamp-1 w-full text-left text-sm font-normal text-foreground underline-offset-4 hover:underline"
            >
              {row.title}
            </button>
            <p className="truncate text-xs tabular-nums text-foreground">
              {row.author ? `${row.author} • ` : ""}ISBN {row.isbn}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Kategori",
      sortKey: "category",
      cellClassName: "text-foreground",
      render: (row) => (
        <span className="block max-w-[115px] truncate" title={row.category}>
          {row.category}
        </span>
      ),
    },
    {
      key: "unitPrice",
      header: "Harga",
      sortKey: "unitPrice",
      align: "right",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (row) => {
        const matchedProduct = products.find((p) => p.id === row.productId);
        return (
          <BookPriceCell
            price={row.unitPrice}
            discount={matchedProduct?.discount}
            align="right"
          />
        );
      },
    },
    {
      key: "unitsSold",
      header: "Terjual",
      sortKey: "units",
      align: "center",
      numeric: true,
      render: (row) => (
        <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-normal text-foreground">
          {row.unitsSold} unit
        </span>
      ),
    },
    {
      key: "totalSales",
      header: "Penjualan",
      sortKey: "sales",
      align: "right",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (row) => formatCurrency(row.totalSales),
    },
    {
      key: "contribution",
      header: "Kontribusi",
      sortKey: "contribution",
      align: "right",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (row) => (
        <span className="text-sm font-normal tabular-nums text-foreground">
          {formatPctId(row.contributionPct)}
        </span>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (row) => (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="font-normal"
          onClick={() => onSelectProduct(row)}
        >
          Lihat Detail
        </Button>
      ),
    },
  ];
}

const REPORT_CATEGORY_COLUMNS: AdminTableColumn<CategoryPerformanceRow>[] = [
  {
    key: "category",
    header: "Kategori",
    sortKey: "category",
    render: (cat) => (
      <div>
        <p className="font-normal text-foreground">{cat.category}</p>
        <p className="text-xs tabular-nums text-foreground">
          {cat.productCount} produk katalog
        </p>
      </div>
    ),
  },
  {
    key: "unitsSold",
    header: "Unit Terjual",
    sortKey: "unitsSold",
    align: "center",
    numeric: true,
    cellClassName: "font-normal text-foreground",
    render: (cat) => `${cat.unitsSold} unit`,
  },
  {
    key: "totalSales",
    header: "Nilai Penjualan",
    sortKey: "totalSales",
    align: "right",
    numeric: true,
    cellClassName: "whitespace-nowrap font-normal text-foreground",
    render: (cat) => formatCurrency(cat.totalSales),
  },
  {
    key: "contribution",
    header: "Kontribusi",
    sortKey: "contribution",
    align: "right",
    numeric: true,
    cellClassName: "whitespace-nowrap font-normal text-foreground",
    render: (cat) => (
      <span className="text-sm font-normal tabular-nums text-foreground">
        {formatPctId(cat.contributionPct)}
      </span>
    ),
  },
];

function buildReportOrderColumns(
  onOpenProductByTitle: (title: string) => void,
): AdminTableColumn<ReportOrderRecord>[] {
  return [
    {
      key: "id",
      header: "No. Pesanan",
      sortKey: "id",
      cellClassName: "whitespace-nowrap",
      render: (rec) => (
        <Link
          href={`/admin/orders/${rec.order.orderNumber || rec.order.id}?from=reports`}
          title={rec.order.orderNumber || rec.order.id}
          className="block max-w-[105px] truncate font-mono text-xs font-normal text-foreground underline-offset-4 hover:underline"
        >
          {rec.order.orderNumber || rec.order.id}
        </Link>
      ),
    },
    {
      key: "date",
      header: "Tanggal",
      sortKey: "date",
      cellClassName: "whitespace-nowrap tabular-nums",
      render: (rec) => {
        const timeParts = formatOrderDateParts(rec.basisTimestamp);
        return (
          <div>
            <div className="font-normal text-foreground">{timeParts.date}</div>
            <div className="text-xs text-foreground">{timeParts.time} WIB</div>
          </div>
        );
      },
    },
    {
      key: "buyer",
      header: "Pembeli",
      sortKey: "buyer",
      render: (rec) => (
        <div className="w-full max-w-[105px] min-w-0">
          <p className="truncate font-normal text-foreground" title={rec.order.buyer.name}>
            {rec.order.buyer.name}
          </p>
          <p className="truncate text-xs text-foreground" title={rec.order.buyer.email}>
            {rec.order.buyer.email}
          </p>
        </div>
      ),
    },
    {
      key: "product",
      header: "Produk",
      render: (rec) => {
        const firstItem = rec.order.items[0];
        return (
          <div className="w-full max-w-[115px] min-w-0">
            <button
              type="button"
              className="line-clamp-1 w-full text-left font-normal text-foreground underline-offset-4 hover:underline"
              title={`Lihat detail produk ${firstItem.title}`}
              onClick={() => onOpenProductByTitle(firstItem.title)}
            >
              {firstItem.title}
            </button>
            {rec.order.items.length > 1 && (
              <p className="truncate text-xs text-foreground">
                +{rec.order.items.length - 1} produk lainnya
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "payment",
      header: "Bayar",
      sortKey: "payment",
      cellClassName: "whitespace-nowrap",
      render: (rec) => (
        <StatusBadge
          status={rec.order.payment.status}
          domain="payment"
          showDot={false}
        />
      ),
    },
    {
      key: "status",
      header: "Status",
      sortKey: "status",
      cellClassName: "whitespace-nowrap",
      render: (rec) => <StatusBadge status={rec.order.status} domain="order" />,
    },
    {
      key: "amount",
      header: "Nilai",
      sortKey: "amount",
      align: "right",
      numeric: true,
      cellClassName: "whitespace-nowrap",
      render: (rec) => (
        <div>
          <div className="font-normal text-foreground">
            {formatCurrency(rec.totalAmount)}
          </div>
          {!rec.isPaid && (
            <div className="text-xs font-normal text-foreground">Belum lunas</div>
          )}
        </div>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (rec) => (
        <Link
          href={`/admin/orders/${rec.order.orderNumber || rec.order.id}?from=reports`}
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
}

export default function LaporanPage() {
  const reports = useAdminReports();
  const { analytics } = reports;

  const productColumns = buildReportProductColumns(
    reports.products,
    reports.setSelectedProductModal,
  );
  const orderColumns = buildReportOrderColumns(reports.openProductDetailByTitle);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Laporan"
        description="Analisis performa penjualan, kontribusi produk dan kategori, serta distribusi aktivitas transaksi UPNVJ Press."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <ReportPeriodPopover
              open={reports.periodFilterOpen}
              onOpenChange={reports.setPeriodFilterOpen}
              period={reports.period}
              activePeriodLabel={reports.activePeriodLabel}
              customStart={reports.customStart}
              customEnd={reports.customEnd}
              hasNonDefaultFilter={reports.hasNonDefaultReportFilter}
              onPeriodSelect={reports.handlePeriodSelect}
              onCustomStartChange={reports.handleCustomStartChange}
              onCustomEndChange={reports.handleCustomEndChange}
              onReset={reports.handleResetReportFilters}
            />
          </div>
        }
      />

      <section className="space-y-3" aria-labelledby="kpi-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              className="text-base font-semibold leading-6 text-foreground"
              id="kpi-heading"
            >
              Ringkasan ({reports.dateRangeLabel})
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <KpiStatCard
            label="Total Penjualan"
            value={formatCurrency(analytics.summary.totalSales)}
            helper={
              <>
                Dari{" "}
                <span className="font-medium text-foreground">
                  {analytics.summary.paidOrders}
                </span>{" "}
                transaksi terbayar ({analytics.summary.totalUnitsSold} unit
                {analytics.summary.totalSales !== analytics.summary.productSalesTotal
                  ? ` • produk ${formatCurrency(analytics.summary.productSalesTotal)}`
                  : ""}
                )
              </>
            }
            icon={BarChart2}
          />
          <KpiStatCard
            label="Total Pesanan"
            value={analytics.summary.totalOrders}
            helper={`${analytics.summary.paidOrders} terbayar • ${analytics.summary.unpaidOrFailedOrders} menunggu/gagal bayar`}
            icon={ShoppingCart}
          />
          <KpiStatCard
            label="Pesanan Selesai"
            value={analytics.summary.completedOrders}
            helper={`${analytics.summary.completionRate}% tingkat penyelesaian`}
            icon={Check}
          />
          <KpiStatCard
            label="Rata-rata Nilai Pesanan"
            value={formatCurrency(analytics.summary.averageOrderValue)}
            helper="Rata-rata transaksi terbayar"
            icon={TrendingUp}
          />
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="trend-heading">
        <div>
          <h2
            className="text-base font-semibold leading-6 text-foreground"
            id="trend-heading"
          >
            Tren Penjualan
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SectionCard
            title="Perkembangan Nilai Penjualan"
            description="Transaksi dengan pembayaran terverifikasi."
            headerAction={
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {formatCurrency(analytics.summary.totalSales)}
              </span>
            }
          >
            <SalesValueTrendChart
              buckets={analytics.trend}
              granularityLabel={analytics.granularityLabel}
            />
          </SectionCard>

          <SectionCard
            title="Jumlah Pesanan Berdasarkan Periode"
            description="Perbandingan pesanan masuk dan transaksi terbayar."
            headerAction={
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {analytics.summary.totalOrders} pesanan
              </span>
            }
          >
            <OrderVolumeTrendChart
              buckets={analytics.trend}
              granularityLabel={analytics.granularityLabel}
            />
          </SectionCard>
        </div>
      </section>

      <section aria-labelledby="product-perf-heading">
        <SectionCard
          title="Performa Produk"
          description="Kuantitas unit terjual dan nilai penjualan dari transaksi terbayar."
          headerAction={
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              {analytics.summary.totalUnitsSold} unit terjual
            </span>
          }
          contentClassName="space-y-4"
        >
          <AdminTableToolbar
            className="gap-4"
            searchProps={{
              resetKey: reports.searchResetKey,
              initialValue: reports.productQuery,
              placeholder: "Cari judul produk, kategori, atau ISBN...",
              onDebouncedChange: reports.setProductQuery,
            }}
            rightContent={
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-foreground">Urutkan:</span>
                <Select
                  value={reports.productSort}
                  items={REPORT_PRODUCT_SORT_ITEMS}
                  onValueChange={reports.handleProductSortSelect}
                >
                  <SelectTrigger className="w-44">
                    <SelectValue placeholder="Pilih urutan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sales">Nilai Penjualan</SelectItem>
                    <SelectItem value="units">Unit Terjual</SelectItem>
                    <SelectItem value="title">Nama A–Z</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            }
          />

          <AdminDataTable
            columns={productColumns}
            data={reports.visibleProducts}
            rowKey={(row) => row.title}
            sortField={reports.productSort}
            sortDirection={reports.productSortDir}
            onSort={reports.handleSortProduct}
            emptyMessage="Produk tidak ditemukan. Ubah kata kunci pencarian produk untuk melihat daftar performa."
            className="[&_th]:px-1.5 [&_td]:px-1.5"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Menampilkan{" "}
              <strong className="font-medium text-foreground">
                {reports.visibleProducts.length}
              </strong>{" "}
              dari{" "}
              <strong className="font-medium text-foreground">
                {analytics.productPerformance.length}
              </strong>{" "}
              produk
            </span>
            <span className="font-medium tabular-nums text-foreground">
              Akumulasi Penjualan Produk:{" "}
              {formatCurrency(analytics.summary.productSalesTotal)}
            </span>
          </div>
        </SectionCard>
      </section>

      <section aria-labelledby="category-perf-heading">
        <SectionCard
          title="Performa Kategori"
          description="Unit terjual, nilai penjualan, dan kontribusi per kategori."
          headerAction={
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              {analytics.categoryPerformance.length} kategori
            </span>
          }
          contentClassName="space-y-4"
        >
          <AdminDataTable
            columns={REPORT_CATEGORY_COLUMNS}
            data={reports.sortedCategories}
            rowKey={(cat) => cat.category}
            sortField={reports.categorySort}
            sortDirection={reports.categorySortDir}
            onSort={reports.handleSortCategory}
            emptyMessage="Belum ada data kategori."
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Total{" "}
              <strong className="font-medium text-foreground">
                {analytics.summary.totalUnitsSold}
              </strong>{" "}
              unit terjual
            </span>
            <span className="font-medium tabular-nums text-foreground">
              Total Kontribusi: {analytics.summary.productSalesTotal > 0 ? "100%" : "0%"} (
              {formatCurrency(analytics.summary.productSalesTotal)})
            </span>
          </div>
        </SectionCard>
      </section>

      <section aria-labelledby="report-orders-heading">
        <SectionCard
          title="Daftar Pesanan pada Periode Laporan"
          description="Rincian pesanan yang membentuk metrik laporan pada filter aktif."
          headerAction={
            reports.selectedStatusFilter !== "Semua" ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => reports.handleStatusFilterChange("Semua")}
              >
                Tampilkan Semua Status
              </Button>
            ) : undefined
          }
          contentClassName="space-y-4"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-muted-foreground">Status:</span>
            <button
              type="button"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                reports.selectedStatusFilter === "Semua"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-accent"
              }`}
              onClick={() => reports.handleStatusFilterChange("Semua")}
            >
              <span>Semua Status</span>
              <span className="tabular-nums opacity-80">
                {analytics.summary.totalOrders}
              </span>
            </button>
            {ALL_ORDER_STATUSES.map((status) => {
              const count =
                analytics.statusDistribution.find((row) => row.status === status)
                  ?.count ?? 0;

              return (
                <button
                  key={status}
                  type="button"
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    reports.selectedStatusFilter === status
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:bg-accent"
                  }`}
                  onClick={() => reports.handleStatusFilterChange(status)}
                >
                  <span>{status}</span>
                  <span className="tabular-nums opacity-80">{count}</span>
                </button>
              );
            })}
          </div>

          <AdminTableToolbar
            className="gap-4"
            searchProps={{
              resetKey: `order-${reports.searchResetKey}`,
              initialValue: reports.orderSearch,
              placeholder: "Cari pesanan, pembeli, atau judul...",
              onDebouncedChange: reports.handleOrderSearchChange,
            }}
          />

          <AdminDataTable
            columns={orderColumns}
            data={reports.paginatedOrderRecords}
            rowKey={(rec) => rec.order.id}
            sortField={reports.orderSort}
            sortDirection={reports.orderSortDir}
            onSort={reports.handleSortOrder}
            emptyMessage="Tidak ada pesanan pada filter ini. Sesuaikan periode, pencarian, atau filter status."
            className="[&_th]:px-1.5 [&_td]:px-1.5"
          />

          <AdminPagination
            showingCount={reports.paginatedOrderRecords.length}
            totalCount={reports.filteredOrderRecordsCount}
            itemLabel="pesanan"
            currentPage={reports.orderPage}
            totalPages={reports.totalOrderPages}
            pageSize={reports.orderPageSize}
            onPageChange={reports.setOrderPage}
            onPageSizeChange={reports.handleOrderPageSizeChange}
          />
        </SectionCard>
      </section>

      <ReportProductModal
        selectedProduct={reports.selectedProductModal}
        catalogProduct={reports.selectedCatalogProduct}
        relatedOrders={reports.selectedProductOrders}
        dateRangeLabel={reports.dateRangeLabel}
        onClose={() => reports.setSelectedProductModal(null)}
      />
    </div>
  );
}
