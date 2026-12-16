"use client";

import { useMemo, useState } from "react";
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

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  OrderVolumeTrendChart,
  SalesValueTrendChart,
} from "@/components/admin/analytics-charts";
import { BookCover } from "@/components/admin/book-cover";
import { KpiStatCard } from "@/components/admin/kpi-stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/section-card";
import { useAdminReport } from "@/hooks/use-admin-report";
import {
  REPORT_REFERENCE_DATE,
  buildReportAnalytics,
  formatCurrency,
  formatDateRangeLabel,
  type PrototypeOrder,
  type ReportCatalogProduct,
} from "@/lib/report-utils";

export type DashboardPeriod = 7 | 30 | 90;
type ProductPerformanceTab = "bestseller" | "latest";

interface DashboardProductRowItem {
  id: string | number;
  product: ReportCatalogProduct;
  statusLabel: "Dipublikasikan" | "Diarsipkan" | "Draft";
  unitsSold: number;
  totalSales: number;
  updated: string;
}

function dashboardShiftDate(isoDate: string, offset: number) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function formatDashboardDate(value: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function getOrderTotal(order: PrototypeOrder): number {
  return (
    order.total ??
    order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  );
}

function toProductStatusLabel(status: ReportCatalogProduct["status"]) {
  if (status === "Published") return "Dipublikasikan" as const;
  if (status === "Archived") return "Diarsipkan" as const;
  return "Draft" as const;
}

export default function AdminDashboardPage() {
  const { products, categories, orders } = useAdminReport();

  const [period, setPeriod] = useState<DashboardPeriod>(30);
  const [productTab, setProductTab] = useState<ProductPerformanceTab>("bestseller");
  const [orderSortField, setOrderSortField] = useState<"id" | "buyer" | "date" | "total" | "payment">("date");
  const [orderSortDir, setOrderSortDir] = useState<"asc" | "desc">("desc");
  const startDate = dashboardShiftDate(REPORT_REFERENCE_DATE, -(period - 1));
  const endDate = REPORT_REFERENCE_DATE;

  const periodAnalytics = useMemo(
    () => buildReportAnalytics(orders, products, categories, startDate, endDate),
    [orders, products, categories, startDate, endDate]
  );

  const allTimeAnalytics = useMemo(
    () =>
      buildReportAnalytics(
        orders,
        products,
        categories,
        orders.reduce(
          (first, o) =>
            o.orderedAt.slice(0, 10) < first ? o.orderedAt.slice(0, 10) : first,
          REPORT_REFERENCE_DATE
        ),
        REPORT_REFERENCE_DATE
      ),
    [orders, products, categories]
  );

  const publishedProducts = products.filter((p) => p.status === "Published");
  const pendingPayments = orders.filter((o) => o.payment.status === "Belum dibayar");
  const totalVerifiedSales = allTimeAnalytics.summary.totalSales;

  const recentOrders = useMemo(() => {
    const latest = [...orders]
      .sort((a, b) => b.orderedAt.localeCompare(a.orderedAt))
      .slice(0, 6);

    return [...latest].sort((a, b) => {
      let cmp = 0;
      if (orderSortField === "id") {
        cmp = (a.orderNumber || a.id).localeCompare(b.orderNumber || b.id, "id", {
          numeric: true,
        });
      }
      else if (orderSortField === "buyer") cmp = a.buyer.name.localeCompare(b.buyer.name, "id");
      else if (orderSortField === "date") cmp = a.orderedAt.localeCompare(b.orderedAt);
      else if (orderSortField === "total") cmp = getOrderTotal(a) - getOrderTotal(b);
      else if (orderSortField === "payment") {
        cmp = a.payment.status.localeCompare(b.payment.status, "id");
      }
      return orderSortDir === "asc" ? cmp : -cmp;
    });
  }, [orders, orderSortField, orderSortDir]);

  const handleSortOrders = (key: string) => {
    const field = key as "id" | "buyer" | "date" | "total" | "payment";
    if (orderSortField === field) {
      setOrderSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setOrderSortField(field);
      setOrderSortDir(field === "date" || field === "total" ? "desc" : "asc");
    }
  };

  const bestSellingProductRows = useMemo<DashboardProductRowItem[]>(() => {
    return allTimeAnalytics.productPerformance
      .filter((item) => item.unitsSold > 0)
      .slice(0, 5)
      .flatMap((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return [];
        return [
          {
            id: product.id,
            product,
            statusLabel: toProductStatusLabel(product.status),
            unitsSold: item.unitsSold,
            totalSales: item.totalSales,
            updated: product.updated || "",
          },
        ];
      });
  }, [allTimeAnalytics, products]);

  const latestPublishedProductRows = useMemo<DashboardProductRowItem[]>(() => {
    return [...publishedProducts]
      .sort((a, b) => (b.updated || "").localeCompare(a.updated || ""))
      .slice(0, 5)
      .map((product) => {
        const performance = allTimeAnalytics.productPerformance.find(
          (item) => item.productId === product.id
        );
        return {
          id: product.id,
          product,
          statusLabel: toProductStatusLabel(product.status),
          unitsSold: performance?.unitsSold ?? 0,
          totalSales: performance?.totalSales ?? 0,
          updated: product.updated || "",
        };
      });
  }, [publishedProducts, allTimeAnalytics]);

  const activeProductRows =
    productTab === "bestseller" ? bestSellingProductRows : latestPublishedProductRows;

  const productPerformanceColumns: AdminTableColumn<DashboardProductRowItem>[] = [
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
            <p className="line-clamp-1 text-xs text-muted-foreground">{product.author || "—"}</p>
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Kategori",
      cellClassName: "whitespace-nowrap text-muted-foreground",
      render: ({ product }) => product.category || "—",
    },
    {
      key: "status",
      header: "Status",
      cellClassName: "whitespace-nowrap",
      render: ({ statusLabel }) => <StatusBadge status={statusLabel} domain="product" />,
    },
    {
      key: "price",
      header: "Harga",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: ({ product }) => formatCurrency(product.price),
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
      cellClassName:
        productTab === "bestseller"
          ? "whitespace-nowrap font-normal text-foreground"
          : "whitespace-nowrap tabular-nums text-muted-foreground",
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
          className="inline-flex items-center gap-1 text-xs font-normal text-foreground underline-offset-4 hover:underline"
        >
          Ubah <ChevronRight className="size-3.5 text-muted-foreground" />
        </Link>
      ),
    },
  ];

  const orderColumns: AdminTableColumn<PrototypeOrder>[] = [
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
      cellClassName: "whitespace-nowrap tabular-nums text-muted-foreground",
      render: (order) => formatDashboardDate(order.orderedAt.slice(0, 10)),
    },
    {
      key: "total",
      header: "Total Pembayaran",
      sortKey: "total",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (order) => formatCurrency(getOrderTotal(order)),
    },
    {
      key: "payment",
      header: "Status Pembayaran",
      sortKey: "payment",
      cellClassName: "whitespace-nowrap",
      render: (order) => <StatusBadge status={order.payment.status} domain="payment" />,
    },
    {
      key: "fulfillment",
      header: "Status Pemenuhan",
      cellClassName: "whitespace-nowrap text-muted-foreground",
      render: (order) =>
        order.status === "Selesai"
          ? "Paket diterima pembeli"
          : order.status === "Sedang Dikirim"
            ? "Dalam perjalanan ke hub tujuan"
            : order.status === "Menunggu Pengiriman"
              ? "Menunggu penjemputan ekspedisi"
              : "Belum diproses",
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (order) => (
        <Link
          href={`/admin/orders/${order.orderNumber || order.id}`}
          className="inline-flex items-center gap-1 text-xs font-normal text-foreground underline-offset-4 hover:underline"
        >
          Detail <ChevronRight className="size-3.5 text-muted-foreground" />
        </Link>
      ),
    },
  ];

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

      {/* Section 1: Ringkasan Operasional */}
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
            value={products.length}
            helper="Mencakup draft, publikasi, dan arsip"
            icon={BookOpen}
          />
          <KpiStatCard
            label="Produk Dipublikasikan"
            value={publishedProducts.length}
            helper={
              products.length
                ? `${Math.round((publishedProducts.length / products.length) * 100)}% dari total produk`
                : "0%"
            }
            icon={Package}
          />
          <KpiStatCard
            label="Total Pesanan Masuk"
            value={orders.length}
            helper="Seluruh pesanan toko"
            icon={ShoppingBag}
          />
          <KpiStatCard
            label="Total Penjualan"
            value={formatCurrency(totalVerifiedSales)}
            helper="Pembayaran terverifikasi"
            icon={TrendingUp}
          />
          <KpiStatCard
            label="Menunggu Pembayaran"
            value={pendingPayments.length}
            helper="Belum ada konfirmasi pembayaran"
            icon={Clock}
          />
        </div>
      </section>

      {/* Section 2: Performa Penjualan */}
      <section aria-label="Performa penjualan" className="space-y-4">
        <div>
          <h2 className="text-base font-semibold leading-6 text-foreground">Performa Penjualan</h2>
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
                {formatDateRangeLabel(startDate, endDate)}
              </div>
            </div>

            <div
              className="inline-flex h-9 items-center rounded-lg bg-muted p-1 text-sm font-medium"
              role="group"
              aria-label="Pilih periode grafik"
            >
              {([7, 30, 90] as DashboardPeriod[]).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPeriod(val)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-all ${
                    period === val
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  aria-pressed={period === val}
                >
                  {val} hari
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <span className="text-xs font-medium text-muted-foreground">
                Total Pendapatan Terverifikasi
              </span>
              <div className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {formatCurrency(periodAnalytics.summary.totalSales)}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <span className="text-xs font-medium text-muted-foreground">
                Total Pesanan pada Periode
              </span>
              <div className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {periodAnalytics.summary.totalOrders}{" "}
                <small className="text-sm font-medium text-muted-foreground">pesanan</small>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Tren Pendapatan</h3>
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
                  <h3 className="text-base font-semibold text-foreground">Jumlah Pesanan</h3>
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

      {/* Section 4: Ringkasan Pesanan */}
      <section aria-label="Ringkasan pesanan" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold leading-6 text-foreground">Ringkasan Pesanan</h2>
            <p className="text-sm font-normal leading-5 text-muted-foreground">
              Pesanan terbaru dengan status pembayaran dan pemenuhan yang dipisahkan.
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-foreground underline-offset-4 hover:underline"
          >
            Kelola pesanan <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        </div>

        <SectionCard
          title="Pesanan Terbaru"
          description="Diurutkan berdasarkan waktu pesanan masuk."
        >
          <AdminDataTable
            columns={orderColumns}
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

      {/* Section 4: Performa Produk */}
      <section aria-label="Performa produk" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold leading-6 text-foreground">Performa Produk</h2>
            <p className="text-sm font-normal leading-5 text-muted-foreground">
              Pantau produk terlaris dan produk terbaru yang tersedia di katalog.
            </p>
          </div>
          <Link
            href="/admin/products"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-foreground underline-offset-4 hover:underline"
          >
            Lihat katalog <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        </div>

        <SectionCard contentClassName="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {productTab === "bestseller" ? "Produk Terlaris" : "Terbaru Dipublikasikan"}
              </h3>
              <p className="text-sm font-normal text-muted-foreground">
                {productTab === "bestseller"
                  ? "Urutan unit terjual terbanyak dari transaksi terverifikasi."
                  : "Produk publikasi aktif dengan pembaruan paling baru."}
              </p>
            </div>

            <div
              className="inline-flex h-9 items-center rounded-lg bg-muted p-1 text-sm font-medium"
              role="tablist"
              aria-label="Pilih tampilan performa produk"
            >
              {(
                [
                  {
                    key: "bestseller",
                    label: `Terlaris (${bestSellingProductRows.length})`,
                  },
                  {
                    key: "latest",
                    label: `Terbaru Dipublikasikan (${latestPublishedProductRows.length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={productTab === tab.key}
                  onClick={() => setProductTab(tab.key)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-all ${
                    productTab === tab.key
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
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

      {/* Section 6: Akses Cepat */}
      <section aria-label="Akses cepat" className="space-y-4">
        <div>
          <h2 className="text-base font-semibold leading-6 text-foreground">Akses Cepat</h2>
          <p className="text-sm font-normal leading-5 text-muted-foreground">
            Langsung menuju aktivitas administrasi.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {[
            { href: "/admin/products/new", label: "Tambah Produk", icon: Plus },
            { href: "/admin/products", label: "Kelola Produk", icon: BookOpen },
            { href: "/admin/categories", label: "Kelola Kategori", icon: FolderTree },
            { href: "/admin/orders", label: "Kelola Pesanan", icon: ShoppingBag },
            { href: "/admin/reports", label: "Laporan Penjualan", icon: TrendingUp },
          ].map((item) => {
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
                  <span className="text-sm font-medium text-foreground">{item.label}</span>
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
