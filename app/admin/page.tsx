"use client";

import Link from "next/link";
import {
  BookOpen,
  ChevronRight,
  Clock,
  FolderTree,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";

import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSegmentedControl } from "@/components/admin/admin-segmented-control";
import {
  OrderVolumeTrendChart,
  SalesValueTrendChart,
} from "@/components/admin/analytics-charts";
import { BookPriceCell } from "@/components/admin/book-price-cell";
import { KpiStatCard } from "@/components/admin/kpi-stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { BookCover } from "@/components/shared/book-cover";
import { buttonVariants } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/section-card";
import { useAdminDashboard } from "@/hooks/admin/use-admin-dashboard";
import {
  DASHBOARD_PERIOD_OPTIONS,
  formatDashboardDate,
  getDashboardOrderTotal,
  getOrderFulfillmentLabel,
  type DashboardProductRowItem,
  type ProductPerformanceTab,
} from "@/lib/admin/dashboard";
import { formatCurrency, type PrototypeOrder } from "@/lib/admin/report-utils";

const QUICK_ACCESS_LINKS = [
  { href: "/admin/products/new", label: "Tambah Produk", icon: Plus },
  { href: "/admin/products", label: "Kelola Produk", icon: BookOpen },
  { href: "/admin/categories", label: "Kelola Kategori", icon: FolderTree },
  { href: "/admin/orders", label: "Kelola Pesanan", icon: ShoppingBag },
  { href: "/admin/reports", label: "Laporan Penjualan", icon: TrendingUp },
] as const;

function buildProductPerformanceColumns(
  productTab: ProductPerformanceTab,
): AdminTableColumn<DashboardProductRowItem>[] {
  return [
    {
      key: "product",
      header: "Produk",
      cellClassName: "min-w-[260px]",
      render: ({ product }) => (
        <div className="flex items-center gap-3">
          <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded border border-border bg-muted">
            <BookCover
              src={product.cover}
              alt={`Sampul ${product.title}`}
              fill
              className="object-cover"
              sizes="36px"
            />
          </div>
          <div className="min-w-0">
            <Link
              href={`/admin/products/${product.slug || product.id}/edit`}
              className="line-clamp-1 font-normal text-foreground underline-offset-4 hover:underline"
              title={product.title}
            >
              {product.title}
            </Link>
            <p className="line-clamp-1 text-xs text-foreground">
              {product.author || "—"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Kategori",
      cellClassName: "whitespace-nowrap text-foreground",
      render: ({ product }) => product.category || "—",
    },
    {
      key: "status",
      header: "Status",
      cellClassName: "whitespace-nowrap",
      render: ({ statusLabel }) => (
        <StatusBadge status={statusLabel} domain="product" />
      ),
    },
    {
      key: "price",
      header: "Harga",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: ({ product }) => (
        <BookPriceCell price={product.price} discount={product.discount} />
      ),
    },
    {
      key: "unitsSold",
      header: "Terjual",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: ({ unitsSold }) => `${unitsSold} unit`,
    },
    {
      key: productTab === "bestseller" ? "totalSales" : "updated",
      header: productTab === "bestseller" ? "Nilai Penjualan" : "Diperbarui",
      numeric: productTab === "bestseller",
      cellClassName: "whitespace-nowrap tabular-nums text-foreground",
      render: (item) =>
        productTab === "bestseller"
          ? formatCurrency(item.totalSales)
          : formatDashboardDate(item.updated),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: ({ product }) => (
        <Link
          href={`/admin/products/${product.slug || product.id}/edit`}
          className={buttonVariants({
            variant: "outline",
            size: "sm",
            className: "font-normal",
          })}
        >
          Ubah
        </Link>
      ),
    },
  ];
}

const DASHBOARD_ORDER_COLUMNS: AdminTableColumn<PrototypeOrder>[] = [
  {
    key: "id",
    header: "ID Pesanan",
    sortKey: "id",
    cellClassName: "whitespace-nowrap",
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
    key: "buyer",
    header: "Nama Pembeli",
    sortKey: "buyer",
    cellClassName: "font-normal text-foreground",
    render: (order) => order.buyer.name,
  },
  {
    key: "date",
    header: "Tanggal Pesanan",
    sortKey: "date",
    cellClassName: "whitespace-nowrap tabular-nums text-foreground",
    render: (order) => formatDashboardDate(order.orderedAt.slice(0, 10)),
  },
  {
    key: "total",
    header: "Total Pembayaran",
    sortKey: "total",
    numeric: true,
    cellClassName: "whitespace-nowrap font-normal text-foreground",
    render: (order) => formatCurrency(getDashboardOrderTotal(order)),
  },
  {
    key: "payment",
    header: "Status Pembayaran",
    sortKey: "payment",
    cellClassName: "whitespace-nowrap",
    render: (order) => (
      <StatusBadge status={order.payment.status} domain="payment" />
    ),
  },
  {
    key: "fulfillment",
    header: "Status Pemenuhan",
    cellClassName: "whitespace-nowrap text-foreground",
    render: (order) => getOrderFulfillmentLabel(order.status),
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

export default function AdminDashboardPage() {
  const {
    period,
    setPeriod,
    dateRangeLabel,
    periodAnalytics,
    productTab,
    setProductTab,
    orderSortField,
    orderSortDir,
    handleSortOrders,
    recentOrders,
    bestSellingProductRows,
    latestPublishedProductRows,
    activeProductRows,
    kpis,
  } = useAdminDashboard();

  const productPerformanceColumns = buildProductPerformanceColumns(productTab);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Dashboard"
        description="Pantau kondisi operasional UPNVJ Press dan aktivitas yang membutuhkan tindak lanjut."
        actions={
          <Link href="/admin/reports" className={buttonVariants({ variant: "default" })}>
            Lihat Laporan
          </Link>
        }
      />

      <section aria-label="Ringkasan operasional" className="space-y-4">
        <div>
          <h2 className="text-base font-semibold leading-6 text-foreground">
            Ringkasan Operasional
          </h2>
          <p className="text-sm font-normal leading-5 text-muted-foreground">
            Gambaran singkat kondisi katalog dan transaksi.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          <KpiStatCard
            label="Total Produk"
            value={kpis.totalProducts}
            helper="Mencakup draft, publikasi, dan arsip"
            icon={BookOpen}
          />
          <KpiStatCard
            label="Produk Dipublikasikan"
            value={kpis.publishedProducts}
            helper={kpis.publishedPercentLabel}
            icon={Package}
          />
          <KpiStatCard
            label="Total Pesanan Masuk"
            value={kpis.totalOrders}
            helper="Seluruh pesanan toko"
            icon={ShoppingBag}
          />
          <KpiStatCard
            label="Total Penjualan"
            value={formatCurrency(kpis.totalVerifiedSales)}
            helper="Pembayaran terverifikasi"
            icon={TrendingUp}
          />
          <KpiStatCard
            label="Menunggu Pembayaran"
            value={kpis.pendingPaymentsCount}
            helper="Belum ada konfirmasi pembayaran"
            icon={Clock}
          />
        </div>
      </section>

      <section aria-label="Performa penjualan" className="space-y-4">
        <div>
          <h2 className="text-base font-semibold leading-6 text-foreground">
            Performa Penjualan
          </h2>
          <p className="text-sm font-normal leading-5 text-muted-foreground">
            Pendapatan dihitung dari transaksi dengan pembayaran yang telah terverifikasi.
          </p>
        </div>

        <SectionCard contentClassName="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                Periode analisis
              </span>
              <div className="mt-0.5 text-sm font-medium text-foreground">
                {dateRangeLabel}
              </div>
            </div>

            <AdminSegmentedControl
              mode="group"
              ariaLabel="Pilih periode grafik"
              value={period}
              onChange={setPeriod}
              items={DASHBOARD_PERIOD_OPTIONS.map((val) => ({
                value: val,
                label: `${val} hari`,
              }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <span className="text-xs font-medium text-muted-foreground">
                Total Pendapatan Terverifikasi
              </span>
              <div className="mt-1 text-xl font-bold leading-7 tracking-tight tabular-nums text-foreground">
                {formatCurrency(periodAnalytics.summary.totalSales)}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <span className="text-xs font-medium text-muted-foreground">
                Total Pesanan pada Periode
              </span>
              <div className="mt-1 text-xl font-bold leading-7 tracking-tight tabular-nums text-foreground">
                {periodAnalytics.summary.totalOrders}{" "}
                <small className="text-sm font-medium text-muted-foreground">pesanan</small>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    Tren Pendapatan
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Nilai transaksi dengan pembayaran terverifikasi
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span className="inline-block size-2 rounded-full bg-primary" />
                  <span>Pendapatan</span>
                </div>
              </div>
              <SalesValueTrendChart
                buckets={periodAnalytics.trend}
                granularityLabel={periodAnalytics.granularityLabel}
              />
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    Jumlah Pesanan
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Total pesanan masuk pada setiap periode
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span className="inline-block size-2 rounded-full bg-primary" />
                  <span>Pesanan</span>
                </div>
              </div>
              <OrderVolumeTrendChart
                buckets={periodAnalytics.trend}
                granularityLabel={periodAnalytics.granularityLabel}
                showLegend={false}
              />
            </div>
          </div>
        </SectionCard>
      </section>

      <section aria-label="Ringkasan pesanan" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold leading-6 text-foreground">
              Ringkasan Pesanan
            </h2>
            <p className="text-sm font-normal leading-5 text-muted-foreground">
              Pesanan terbaru dengan status pembayaran dan pemenuhan yang dipisahkan.
            </p>
          </div>
          <Link
            href="/admin/orders"
            className={buttonVariants({ variant: "default", size: "sm" })}
          >
            Kelola pesanan <ChevronRight className="size-4" />
          </Link>
        </div>

        <SectionCard
          title="Pesanan Terbaru"
          description="Diurutkan berdasarkan waktu pesanan masuk."
        >
          <AdminDataTable
            columns={DASHBOARD_ORDER_COLUMNS}
            data={recentOrders}
            rowKey={(order) => order.id}
            sortField={orderSortField}
            sortDirection={orderSortDir}
            onSort={handleSortOrders}
            emptyMessage="Belum ada pesanan masuk."
            className="[&_th]:px-2.5 [&_td]:px-2.5"
          />
        </SectionCard>
      </section>

      <section aria-label="Performa produk" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold leading-6 text-foreground">
              Performa Produk
            </h2>
            <p className="text-sm font-normal leading-5 text-muted-foreground">
              Pantau produk terlaris dan produk terbaru yang tersedia di katalog.
            </p>
          </div>
          <Link
            href="/admin/products"
            className={buttonVariants({ variant: "default", size: "sm" })}
          >
            Lihat katalog <ChevronRight className="size-4" />
          </Link>
        </div>

        <SectionCard contentClassName="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {productTab === "bestseller"
                  ? "Produk Terlaris"
                  : "Terbaru Dipublikasikan"}
              </h3>
              <p className="text-sm font-normal text-muted-foreground">
                {productTab === "bestseller"
                  ? "Urutan unit terjual terbanyak dari transaksi terverifikasi."
                  : "Produk publikasi aktif dengan pembaruan paling baru."}
              </p>
            </div>

            <AdminSegmentedControl
              mode="tablist"
              ariaLabel="Pilih tampilan performa produk"
              value={productTab}
              onChange={setProductTab}
              items={
                [
                  {
                    value: "bestseller",
                    label: `Terlaris (${bestSellingProductRows.length})`,
                  },
                  {
                    value: "latest",
                    label: `Terbaru Dipublikasikan (${latestPublishedProductRows.length})`,
                  },
                ] as const
              }
            />
          </div>

          <AdminDataTable
            columns={productPerformanceColumns}
            data={activeProductRows}
            rowKey={(item) => String(item.id)}
            emptyMessage={
              productTab === "bestseller"
                ? "Belum ada data penjualan terverifikasi."
                : "Belum ada produk yang dipublikasikan."
            }
          />
        </SectionCard>
      </section>

      <section aria-label="Akses cepat" className="space-y-4">
        <div>
          <h2 className="text-base font-semibold leading-6 text-foreground">
            Akses Cepat
          </h2>
          <p className="text-sm font-normal leading-5 text-muted-foreground">
            Langsung menuju aktivitas administrasi.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {QUICK_ACCESS_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-xs transition-colors hover:bg-accent/60"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-4" />
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {item.label}
                  </span>
                </div>
                <ChevronRight className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
