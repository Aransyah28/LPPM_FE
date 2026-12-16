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
import { SectionCard } from "@/components/ui/section-card";
import { useAdminReport } from "@/hooks/use-admin-report";
import {
  REPORT_REFERENCE_DATE,
  buildReportAnalytics,
  formatCompactRupiah,
  formatCurrency,
  formatDateRangeLabel,
  type PrototypeOrder,
  type ReportCatalogProduct,
} from "@/lib/report-utils";
import { useAdminStore } from "@/stores/admin-store";

export type DashboardSubmissionStatus = "Diterima" | "Diproses" | "Selesai";
export type DashboardPeriod = 7 | 30 | 90;

interface DashboardSubmissionRow {
  id: string;
  kode: string;
  title: string;
  date: string;
  author: string;
  category: string;
  status: DashboardSubmissionStatus;
}

const dashboardSubmissionPriority: Record<DashboardSubmissionStatus, number> = {
  Diproses: 1,
  Diterima: 2,
  Selesai: 3,
};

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

function DashboardProductRow({
  product,
  metricLabel,
  metricValue,
  helper,
}: {
  product: ReportCatalogProduct;
  metricLabel: string;
  metricValue: string;
  helper: string;
}) {
  const statusLabel =
    product.status === "Published"
      ? "Dipublikasikan"
      : product.status === "Archived"
        ? "Diarsipkan"
        : "Draft";

  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 py-3 last:border-b-0">
      <div className="flex min-w-0 items-center gap-3">
        <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-100">
          <BookCover
            src={product.cover}
            alt={`Sampul ${product.title}`}
            fill
            className="object-cover"
            sizes="40px"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <strong
            className="line-clamp-1 text-sm font-medium text-slate-900"
            title={product.title}
          >
            {product.title}
          </strong>
          <span className="text-xs text-slate-600">{product.category}</span>
          <div className="mt-0.5 flex items-center gap-2">
            <StatusBadge status={statusLabel} domain="product" showDot={false} />
            <span className="text-xs text-slate-600">{helper}</span>
          </div>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <div className="text-sm font-medium tabular-nums text-slate-900">{metricValue}</div>
        <div className="text-xs text-slate-600">{metricLabel}</div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { products, categories, orders } = useAdminReport();
  const submissions = useAdminStore((s) => s.submissions);

  const [period, setPeriod] = useState<DashboardPeriod>(30);
  const [subSortField, setSubSortField] = useState<"priority" | "kode" | "title" | "date" | "status">("priority");
  const [subSortDir, setSubSortDir] = useState<"asc" | "desc">("asc");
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

  const submissionRows = useMemo<DashboardSubmissionRow[]>(() => {
    const mapped = submissions.map((item) => ({
      id: item.id,
      kode: item.kode || item.id,
      title: item.judulKarya,
      date: item.createdAt?.slice(0, 10) || "",
      author: item.penulis || "—",
      category: item.kategori,
      status: ({
        menunggu: "Diterima",
        diproses: "Diproses",
        selesai: "Selesai",
      } as const)[item.status],
    }));

    return [...mapped].sort((a, b) => {
      if (subSortField === "priority") {
        return (
          dashboardSubmissionPriority[a.status] - dashboardSubmissionPriority[b.status] ||
          b.date.localeCompare(a.date)
        );
      }

      let cmp = 0;
      if (subSortField === "kode") cmp = a.kode.localeCompare(b.kode, "id", { numeric: true });
      else if (subSortField === "title") cmp = a.title.localeCompare(b.title, "id");
      else if (subSortField === "date") cmp = a.date.localeCompare(b.date);
      else if (subSortField === "status") {
        cmp = dashboardSubmissionPriority[a.status] - dashboardSubmissionPriority[b.status];
      }

      return subSortDir === "asc" ? cmp : -cmp;
    });
  }, [submissions, subSortField, subSortDir]);

  const submissionCounts = useMemo(
    () => ({
      Diterima: submissionRows.filter((item) => item.status === "Diterima").length,
      Diproses: submissionRows.filter((item) => item.status === "Diproses").length,
      Selesai: submissionRows.filter((item) => item.status === "Selesai").length,
    }),
    [submissionRows]
  );

  const recentOrders = useMemo(() => {
    const latest = [...orders]
      .sort((a, b) => b.orderedAt.localeCompare(a.orderedAt))
      .slice(0, 6);

    return [...latest].sort((a, b) => {
      let cmp = 0;
      if (orderSortField === "id") cmp = a.id.localeCompare(b.id, "id", { numeric: true });
      else if (orderSortField === "buyer") cmp = a.buyer.name.localeCompare(b.buyer.name, "id");
      else if (orderSortField === "date") cmp = a.orderedAt.localeCompare(b.orderedAt);
      else if (orderSortField === "total") cmp = getOrderTotal(a) - getOrderTotal(b);
      else if (orderSortField === "payment") {
        cmp = a.payment.status.localeCompare(b.payment.status, "id");
      }
      return orderSortDir === "asc" ? cmp : -cmp;
    });
  }, [orders, orderSortField, orderSortDir]);

  const handleSortSubmissions = (key: string) => {
    const field = key as "kode" | "title" | "date" | "status";
    if (subSortField === field) {
      setSubSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSubSortField(field);
      setSubSortDir(field === "date" ? "desc" : "asc");
    }
  };

  const handleSortOrders = (key: string) => {
    const field = key as "id" | "buyer" | "date" | "total" | "payment";
    if (orderSortField === field) {
      setOrderSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setOrderSortField(field);
      setOrderSortDir(field === "date" || field === "total" ? "desc" : "asc");
    }
  };

  const bestSellingProducts = useMemo(
    () => allTimeAnalytics.productPerformance.filter((item) => item.unitsSold > 0).slice(0, 3),
    [allTimeAnalytics]
  );

  const latestPublishedProducts = useMemo(
    () =>
      [...publishedProducts]
        .sort((a, b) => (b.updated || "").localeCompare(a.updated || ""))
        .slice(0, 3),
    [publishedProducts]
  );

  const submissionColumns: AdminTableColumn<DashboardSubmissionRow>[] = [
    {
      key: "kode",
      header: "ID Pengajuan",
      sortKey: "kode",
      cellClassName: "whitespace-nowrap font-medium text-slate-900",
      render: (item) => (
        <Link
          href={`/admin/pengajuan/${item.id}`}
          className="text-slate-900 hover:text-blue-700 hover:underline"
        >
          {item.kode}
        </Link>
      ),
    },
    {
      key: "title",
      header: "Judul Karya",
      sortKey: "title",
      cellClassName: "max-w-sm",
      render: (item) => (
        <Link
          href={`/admin/pengajuan/${item.id}`}
          className="line-clamp-1 font-medium text-slate-900 transition-colors hover:text-blue-700"
          title={item.title}
        >
          {item.title}
        </Link>
      ),
    },
    {
      key: "date",
      header: "Tanggal Pengajuan",
      sortKey: "date",
      cellClassName: "whitespace-nowrap tabular-nums text-slate-700",
      render: (item) => formatDashboardDate(item.date),
    },
    {
      key: "status",
      header: "Status Pengajuan",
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
        <Link
          href={`/admin/pengajuan/${item.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
        >
          Lihat detail <ChevronRight className="size-3.5" />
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
          href={`/admin/pesanan/${order.id}`}
          className="font-mono text-xs font-medium text-blue-700 hover:underline"
        >
          {order.id}
        </Link>
      ),
    },
    {
      key: "buyer",
      header: "Nama Pembeli",
      sortKey: "buyer",
      cellClassName: "font-medium text-slate-900",
      render: (order) => order.buyer.name,
    },
    {
      key: "date",
      header: "Tanggal Pesanan",
      sortKey: "date",
      cellClassName: "whitespace-nowrap tabular-nums text-slate-700",
      render: (order) => formatDashboardDate(order.orderedAt.slice(0, 10)),
    },
    {
      key: "total",
      header: "Total Pembayaran",
      sortKey: "total",
      numeric: true,
      cellClassName: "whitespace-nowrap font-medium text-slate-900",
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
      cellClassName: "whitespace-nowrap text-slate-700",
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
          href={`/admin/pesanan/${order.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
        >
          Detail <ChevronRight className="size-3.5" />
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Dashboard"
        description="Pantau kondisi operasional UPNVJ Press dan aktivitas yang membutuhkan tindak lanjut."
      />

      {/* Section 1: Ringkasan Operasional */}
      <section aria-label="Ringkasan operasional" className="space-y-4">
        <div>
          <h2 className="text-base font-medium leading-6 text-slate-900">
            Ringkasan Operasional
          </h2>
          <p className="text-xs leading-5 text-slate-600">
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
            value={formatCompactRupiah(totalVerifiedSales)}
            helper="Pembayaran terverifikasi"
            icon={TrendingUp}
            iconTone="emerald"
          />
          <KpiStatCard
            label="Menunggu Pembayaran"
            value={pendingPayments.length}
            helper="Belum ada konfirmasi pembayaran"
            icon={Clock}
            iconTone="amber"
          />
        </div>
      </section>

      {/* Section 2: Ringkasan Pengajuan */}
      <section aria-label="Ringkasan pengajuan publikasi" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-medium leading-6 text-slate-900">
              Ringkasan Pengajuan Publikasi
            </h2>
            <p className="text-xs leading-5 text-slate-600">
              Pengajuan karya dari LPPM, diprioritaskan berdasarkan kebutuhan tindak lanjut.
            </p>
          </div>
          <Link
            href="/admin/pengajuan"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
          >
            Lihat semua pengajuan <ChevronRight className="size-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiStatCard label="Total Pengajuan" value={submissionRows.length} />
          <KpiStatCard label="Diterima" value={submissionCounts.Diterima} />
          <KpiStatCard label="Diproses" value={submissionCounts.Diproses} />
          <KpiStatCard label="Selesai" value={submissionCounts.Selesai} />
        </div>

        <SectionCard
          title="Pengajuan Terbaru"
          description="Pengajuan yang memerlukan perhatian admin ditampilkan lebih dahulu."
        >
          <AdminDataTable
            columns={submissionColumns}
            data={submissionRows.slice(0, 5)}
            rowKey={(item) => item.id}
            sortField={subSortField === "priority" ? undefined : subSortField}
            sortDirection={subSortDir}
            onSort={handleSortSubmissions}
            emptyMessage="Belum ada pengajuan publikasi."
            striped
          />
        </SectionCard>
      </section>

      {/* Section 3: Performa Penjualan */}
      <section aria-label="Performa penjualan" className="space-y-4">
        <div>
          <h2 className="text-base font-medium leading-6 text-slate-900">Performa Penjualan</h2>
          <p className="text-xs leading-5 text-slate-600">
            Pendapatan dihitung dari transaksi dengan pembayaran yang telah terverifikasi.
          </p>
        </div>

        <SectionCard className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <span className="text-xs font-medium uppercase tracking-wide text-slate-600">
                Periode analisis
              </span>
              <div className="mt-0.5 text-sm font-medium text-slate-900">
                {formatDateRangeLabel(startDate, endDate)}
              </div>
            </div>

            <div
              className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs font-medium"
              role="group"
              aria-label="Pilih periode grafik"
            >
              {([7, 30, 90] as DashboardPeriod[]).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPeriod(val)}
                  className={`rounded-md px-3 py-1.5 transition-all ${
                    period === val
                      ? "bg-white font-medium text-blue-700 shadow-xs"
                      : "text-slate-700 hover:text-slate-900"
                  }`}
                  aria-pressed={period === val}
                >
                  {val} hari
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <span className="text-xs font-medium text-slate-600">
                Total Pendapatan Terverifikasi
              </span>
              <div className="mt-1 text-2xl font-medium tabular-nums text-slate-900">
                {formatCurrency(periodAnalytics.summary.totalSales)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <span className="text-xs font-medium text-slate-600">
                Total Pesanan pada Periode
              </span>
              <div className="mt-1 text-2xl font-medium tabular-nums text-slate-900">
                {periodAnalytics.summary.totalOrders}{" "}
                <small className="text-sm font-medium text-slate-600">pesanan</small>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-medium text-slate-900">Tren Pendapatan</h3>
                  <p className="text-xs text-slate-600">
                    Nilai transaksi dengan pembayaran terverifikasi
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <span className="inline-block size-2 rounded-full bg-blue-600" />
                  <span>Pendapatan</span>
                </div>
              </div>
              <SalesValueTrendChart
                buckets={periodAnalytics.trend}
                granularityLabel={periodAnalytics.granularityLabel}
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-medium text-slate-900">Jumlah Pesanan</h3>
                  <p className="text-xs text-slate-600">
                    Total pesanan masuk pada setiap periode
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <span className="inline-block size-2 rounded-full bg-blue-600" />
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
            <h2 className="text-base font-medium leading-6 text-slate-900">Ringkasan Pesanan</h2>
            <p className="text-xs leading-5 text-slate-600">
              Pesanan terbaru dengan status pembayaran dan pemenuhan yang dipisahkan.
            </p>
          </div>
          <Link
            href="/admin/pesanan"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
          >
            Kelola pesanan <ChevronRight className="size-3.5" />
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
            striped
          />
        </SectionCard>
      </section>

      {/* Section 5: Performa Produk */}
      <section aria-label="Performa produk" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-medium leading-6 text-slate-900">Performa Produk</h2>
            <p className="text-xs leading-5 text-slate-600">
              Pantau produk terlaris dan produk terbaru yang tersedia di katalog.
            </p>
          </div>
          <Link
            href="/admin/produk"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
          >
            Lihat katalog <ChevronRight className="size-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SectionCard
            title="Produk Terlaris"
            description="Berdasarkan unit dari transaksi terverifikasi."
          >
            <div>
              {bestSellingProducts.map((item) => {
                const product = products.find((p) => p.id === item.productId);
                if (!product) return null;
                return (
                  <DashboardProductRow
                    key={product.id}
                    product={product}
                    metricValue={`${item.unitsSold} unit`}
                    metricLabel="terjual"
                    helper={`${formatCurrency(item.totalSales)} nilai penjualan`}
                  />
                );
              })}
              {bestSellingProducts.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-600">
                  Belum ada data penjualan terverifikasi.
                </p>
              )}
            </div>
          </SectionCard>

          <SectionCard
            title="Terbaru Dipublikasikan"
            description="Produk dengan status publikasi aktif dan tanggal pembaruan terbaru."
          >
            <div>
              {latestPublishedProducts.map((product) => {
                const performance = allTimeAnalytics.productPerformance.find(
                  (item) => item.productId === product.id
                );
                return (
                  <DashboardProductRow
                    key={product.id}
                    product={product}
                    metricValue={`${performance?.unitsSold ?? 0} unit`}
                    metricLabel="terjual"
                    helper={`Diperbarui ${formatDashboardDate(product.updated || "")}`}
                  />
                );
              })}
              {latestPublishedProducts.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-600">
                  Belum ada produk yang dipublikasikan.
                </p>
              )}
            </div>
          </SectionCard>
        </div>
      </section>

      {/* Section 6: Akses Cepat */}
      <section aria-label="Akses cepat" className="space-y-4">
        <div>
          <h2 className="text-base font-medium leading-6 text-slate-900">Akses Cepat</h2>
          <p className="text-xs leading-5 text-slate-600">
            Langsung menuju aktivitas administrasi.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {[
            { href: "/admin/produk/buat", label: "Tambah Produk", icon: Plus },
            { href: "/admin/produk", label: "Kelola Produk", icon: BookOpen },
            { href: "/admin/kategori", label: "Kelola Kategori", icon: FolderTree },
            { href: "/admin/pesanan", label: "Kelola Pesanan", icon: ShoppingBag },
            { href: "/admin/laporan", label: "Laporan Penjualan", icon: TrendingUp },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:border-blue-400 hover:shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                    <Icon className="size-4" />
                  </div>
                  <strong className="text-xs font-medium text-slate-900">{item.label}</strong>
                </div>
                <ChevronRight className="size-4 text-slate-500 transition-colors group-hover:text-blue-600" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
