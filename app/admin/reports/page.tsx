"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart2,
  Calendar,
  Check,
  ChevronDown,
  ExternalLink,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPagination } from "@/components/admin/admin-pagination";
import {
  OrderVolumeTrendChart,
  SalesValueTrendChart,
} from "@/components/admin/analytics-charts";
import { BookCover } from "@/components/admin/book-cover";
import { DebouncedSearchInput } from "@/components/admin/debounced-search-input";
import { KpiStatCard } from "@/components/admin/kpi-stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SectionCard } from "@/components/ui/section-card";
import { useAdminReport } from "@/hooks/use-admin-report";
import {
  ALL_ORDER_STATUSES,
  REPORT_PERIOD_OPTIONS,
  REPORT_REFERENCE_DATE,
  buildReportAnalytics,
  formatCurrency,
  formatDateRangeLabel,
  formatOrderDate,
  formatOrderDateParts,
  formatPctId,
  resolveReportDateRange,
  type CategoryPerformanceRow,
  type OrderStatus,
  type ProductPerformanceRow,
  type ReportPeriodPreset,
} from "@/lib/report-utils";

type ReportOrderRecord = ReturnType<typeof buildReportAnalytics>["filteredRecords"][number];

type StoredReportFilter = {
  period: ReportPeriodPreset;
  customStart: string;
  customEnd: string;
};

const REPORT_STORAGE_KEY = "upnvj-report-active-filters";

function loadStoredFilters(): StoredReportFilter {
  try {
    const raw = sessionStorage.getItem(REPORT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredReportFilter>;
      if (parsed.period) {
        return {
          period: parsed.period,
          customStart:
            parsed.customStart || resolveReportDateRange("30-hari", "", "").startDate,
          customEnd: parsed.customEnd || REPORT_REFERENCE_DATE,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    period: "30-hari",
    customStart: resolveReportDateRange("30-hari", "", "").startDate,
    customEnd: REPORT_REFERENCE_DATE,
  };
}

export default function LaporanPage() {
  const { orders, products, categories } = useAdminReport();
  const initialFilter = useMemo(() => loadStoredFilters(), []);
  const [period, setPeriod] = useState<ReportPeriodPreset>(initialFilter.period);
  const [customStart, setCustomStart] = useState(initialFilter.customStart);
  const [customEnd, setCustomEnd] = useState(initialFilter.customEnd);
  const [periodFilterOpen, setPeriodFilterOpen] = useState(false);

  const [productQuery, setProductQuery] = useState("");
  const [productSort, setProductSort] = useState<
    "sales" | "units" | "title" | "category" | "unitPrice" | "contribution"
  >("sales");
  const [productSortDir, setProductSortDir] = useState<"asc" | "desc">("desc");

  const [categorySort, setCategorySort] = useState<
    "category" | "unitsSold" | "totalSales" | "contribution"
  >("totalSales");
  const [categorySortDir, setCategorySortDir] = useState<"asc" | "desc">("desc");

  const [orderSort, setOrderSort] = useState<
    "id" | "date" | "buyer" | "payment" | "status" | "amount"
  >("date");
  const [orderSortDir, setOrderSortDir] = useState<"asc" | "desc">("desc");

  const [selectedStatusFilter, setSelectedStatusFilter] = useState<"Semua" | OrderStatus>(
    "Semua"
  );
  const [orderSearch, setOrderSearch] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [orderPage, setOrderPage] = useState(1);
  const [selectedProductModal, setSelectedProductModal] =
    useState<ProductPerformanceRow | null>(null);

  useEffect(() => {
    const payload: StoredReportFilter = { period, customStart, customEnd };
    try {
      sessionStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [period, customStart, customEnd]);

  const { startDate, endDate } = useMemo(
    () => resolveReportDateRange(period, customStart, customEnd),
    [period, customStart, customEnd]
  );

  const analytics = useMemo(
    () => buildReportAnalytics(orders, products, categories, startDate, endDate),
    [startDate, endDate, orders, products, categories]
  );

  const activePeriodLabel =
    REPORT_PERIOD_OPTIONS.find((item) => item.value === period)?.label ?? "Periode";
  const dateRangeLabel = formatDateRangeLabel(startDate, endDate);
  const hasNonDefaultReportFilter = period !== "30-hari";

  function handlePeriodSelect(nextPeriod: ReportPeriodPreset) {
    if (nextPeriod === "kustom" && period !== "kustom") {
      setCustomStart(startDate);
      setCustomEnd(endDate);
    }
    setPeriod(nextPeriod);
    setOrderPage(1);
    if (nextPeriod !== "kustom") setPeriodFilterOpen(false);
  }

  function handleResetReportFilters() {
    setPeriod("30-hari");
    setCustomStart(resolveReportDateRange("30-hari", "", "").startDate);
    setCustomEnd(REPORT_REFERENCE_DATE);
    setSelectedStatusFilter("Semua");
    setOrderSearch("");
    setSearchResetKey((k) => k + 1);
    setOrderPage(1);
    setPeriodFilterOpen(false);
  }

  const visibleProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    const filtered = analytics.productPerformance.filter(
      (item) =>
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.author || "").toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.isbn.toLowerCase().includes(q)
    );
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (productSort === "units") {
        cmp = a.unitsSold - b.unitsSold || a.totalSales - b.totalSales;
      } else if (productSort === "title") {
        cmp = a.title.localeCompare(b.title, "id");
      } else if (productSort === "category") {
        cmp = a.category.localeCompare(b.category, "id");
      } else if (productSort === "unitPrice") {
        cmp = a.unitPrice - b.unitPrice;
      } else if (productSort === "contribution") {
        cmp = a.contributionPct - b.contributionPct;
      } else {
        cmp = a.totalSales - b.totalSales || a.unitsSold - b.unitsSold;
      }
      if (cmp === 0) cmp = a.title.localeCompare(b.title, "id");
      return productSortDir === "asc" ? cmp : -cmp;
    });
  }, [analytics.productPerformance, productQuery, productSort, productSortDir]);

  const sortedCategories = useMemo(() => {
    return [...analytics.categoryPerformance].sort((a, b) => {
      let cmp = 0;
      if (categorySort === "category") {
        cmp = a.category.localeCompare(b.category, "id");
      } else if (categorySort === "unitsSold") {
        cmp = a.unitsSold - b.unitsSold;
      } else if (categorySort === "contribution") {
        cmp = a.contributionPct - b.contributionPct;
      } else {
        cmp = a.totalSales - b.totalSales;
      }
      if (cmp === 0) cmp = a.category.localeCompare(b.category, "id");
      return categorySortDir === "asc" ? cmp : -cmp;
    });
  }, [analytics.categoryPerformance, categorySort, categorySortDir]);

  const filteredOrderRecords = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    const filtered = analytics.filteredRecords.filter((rec) => {
      const matchesStatus =
        selectedStatusFilter === "Semua" || rec.order.status === selectedStatusFilter;
      const matchesQuery =
        !q ||
        rec.order.id.toLowerCase().includes(q) ||
        rec.order.buyer.name.toLowerCase().includes(q) ||
        rec.order.buyer.email.toLowerCase().includes(q) ||
        rec.order.items.some((item) => item.title.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (orderSort === "id") {
        cmp = a.order.id.localeCompare(b.order.id, "id", { numeric: true });
      } else if (orderSort === "date") {
        cmp = new Date(a.basisTimestamp).getTime() - new Date(b.basisTimestamp).getTime();
      } else if (orderSort === "buyer") {
        cmp = a.order.buyer.name.localeCompare(b.order.buyer.name, "id");
      } else if (orderSort === "payment") {
        cmp = a.order.payment.status.localeCompare(b.order.payment.status, "id");
      } else if (orderSort === "status") {
        cmp = a.order.status.localeCompare(b.order.status, "id");
      } else if (orderSort === "amount") {
        cmp = a.totalAmount - b.totalAmount;
      }
      return orderSortDir === "asc" ? cmp : -cmp;
    });
  }, [analytics.filteredRecords, selectedStatusFilter, orderSearch, orderSort, orderSortDir]);

  const handleSortProduct = (key: string) => {
    const field = key as typeof productSort;
    if (productSort === field) {
      setProductSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setProductSort(field);
      setProductSortDir(field === "title" || field === "category" ? "asc" : "desc");
    }
  };

  const handleSortCategory = (key: string) => {
    const field = key as typeof categorySort;
    if (categorySort === field) {
      setCategorySortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setCategorySort(field);
      setCategorySortDir(field === "category" ? "asc" : "desc");
    }
  };

  const handleSortOrder = (key: string) => {
    const field = key as typeof orderSort;
    if (orderSort === field) {
      setOrderSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setOrderSort(field);
      setOrderSortDir(field === "date" || field === "amount" ? "desc" : "asc");
    }
    setOrderPage(1);
  };

  const orderPageSize = 10;
  const totalOrderPages = Math.max(1, Math.ceil(filteredOrderRecords.length / orderPageSize));
  const safeOrderPage = Math.min(orderPage, totalOrderPages);
  const paginatedOrderRecords = filteredOrderRecords.slice(
    (safeOrderPage - 1) * orderPageSize,
    safeOrderPage * orderPageSize
  );

  const selectedCatalogProduct = selectedProductModal
    ? products.find(
        (p) =>
          p.id === selectedProductModal.productId ||
          p.title.toLowerCase() === selectedProductModal.title.toLowerCase()
      ) ?? null
    : null;

  const selectedProductOrders = selectedProductModal
    ? analytics.filteredRecords.filter((rec) =>
        selectedProductModal.relatedOrderIds.includes(rec.order.id)
      )
    : [];

  function openProductDetailByTitle(title: string) {
    const found = analytics.productPerformance.find(
      (row) => row.title.toLowerCase() === title.toLowerCase()
    );
    if (found) setSelectedProductModal(found);
  }

  const productColumns: AdminTableColumn<ProductPerformanceRow>[] = [
    {
      key: "product",
      header: "Produk",
      sortKey: "title",
      cellClassName: "max-w-xs",
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="relative size-11 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
            <BookCover
              src={row.cover}
              alt={row.title}
              fill
              sizes="44px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setSelectedProductModal(row)}
              className="line-clamp-2 text-left text-sm font-medium text-slate-900 transition-colors hover:text-blue-700"
            >
              {row.title}
            </button>
            <p className="truncate text-xs tabular-nums text-slate-600">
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
      cellClassName: "whitespace-nowrap text-slate-700",
      render: (row) => row.category,
    },
    {
      key: "unitPrice",
      header: "Harga Satuan",
      sortKey: "unitPrice",
      align: "right",
      numeric: true,
      cellClassName: "whitespace-nowrap font-medium text-slate-900",
      render: (row) => formatCurrency(row.unitPrice),
    },
    {
      key: "unitsSold",
      header: "Unit Terjual",
      sortKey: "units",
      align: "center",
      numeric: true,
      render: (row) => (
        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
          {row.unitsSold} unit
        </span>
      ),
    },
    {
      key: "totalSales",
      header: "Total Penjualan",
      sortKey: "sales",
      align: "right",
      numeric: true,
      cellClassName: "whitespace-nowrap font-medium text-slate-900",
      render: (row) => formatCurrency(row.totalSales),
    },
    {
      key: "contribution",
      header: "Kontribusi",
      sortKey: "contribution",
      cellClassName: "whitespace-nowrap",
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="w-11 text-xs font-medium tabular-nums text-slate-800">
            {formatPctId(row.contributionPct)}
          </span>
          <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-600"
              style={{ width: `${Math.min(100, Math.max(2, row.contributionPct))}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedProductModal(row)}
          className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
        >
          Lihat Detail
        </button>
      ),
    },
  ];

  const categoryColumns: AdminTableColumn<CategoryPerformanceRow>[] = [
    {
      key: "category",
      header: "Kategori",
      sortKey: "category",
      render: (cat) => (
        <div>
          <p className="font-medium text-slate-900">{cat.category}</p>
          <p className="text-xs tabular-nums text-slate-600">{cat.productCount} produk katalog</p>
        </div>
      ),
    },
    {
      key: "unitsSold",
      header: "Unit Terjual",
      sortKey: "unitsSold",
      align: "center",
      numeric: true,
      cellClassName: "font-medium text-slate-900",
      render: (cat) => `${cat.unitsSold} unit`,
    },
    {
      key: "totalSales",
      header: "Nilai Penjualan",
      sortKey: "totalSales",
      align: "right",
      numeric: true,
      cellClassName: "whitespace-nowrap font-medium text-slate-900",
      render: (cat) => formatCurrency(cat.totalSales),
    },
    {
      key: "contribution",
      header: "Kontribusi",
      sortKey: "contribution",
      cellClassName: "whitespace-nowrap",
      render: (cat) => (
        <div className="flex items-center gap-2">
          <span className="w-11 text-xs font-medium tabular-nums text-slate-800">
            {formatPctId(cat.contributionPct)}
          </span>
          <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-600"
              style={{ width: `${Math.min(100, Math.max(2, cat.contributionPct))}%` }}
            />
          </div>
        </div>
      ),
    },
  ];

  const orderColumns: AdminTableColumn<ReportOrderRecord>[] = [
    {
      key: "id",
      header: "Nomor Pesanan",
      sortKey: "id",
      cellClassName: "whitespace-nowrap",
      render: (rec) => (
        <Link
          href={`/admin/orders/${rec.order.orderNumber || rec.order.id}?from=reports`}
          title={rec.order.id}
          className="font-mono text-xs font-medium text-blue-700 hover:underline"
        >
          {rec.order.orderNumber || rec.order.id}
        </Link>
      ),
    },
    {
      key: "date",
      header: "Tanggal Dibuat",
      sortKey: "date",
      cellClassName: "whitespace-nowrap tabular-nums",
      render: (rec) => {
        const timeParts = formatOrderDateParts(rec.basisTimestamp);
        return (
          <div>
            <div className="font-medium text-slate-900">{timeParts.date}</div>
            <div className="text-xs text-slate-600">{timeParts.time} WIB</div>
          </div>
        );
      },
    },
    {
      key: "buyer",
      header: "Pembeli",
      sortKey: "buyer",
      cellClassName: "whitespace-nowrap",
      render: (rec) => (
        <div>
          <p className="font-medium text-slate-900">{rec.order.buyer.name}</p>
          <p className="text-xs text-slate-600">{rec.order.buyer.email}</p>
        </div>
      ),
    },
    {
      key: "product",
      header: "Produk",
      cellClassName: "max-w-xs",
      render: (rec) => {
        const firstItem = rec.order.items[0];
        return (
          <div>
            <button
              type="button"
              className="line-clamp-1 text-left font-medium text-slate-900 transition-colors hover:text-blue-700"
              title={`Lihat detail produk ${firstItem.title}`}
              onClick={() => openProductDetailByTitle(firstItem.title)}
            >
              {firstItem.title}
            </button>
            {rec.order.items.length > 1 && (
              <p className="text-xs text-slate-600">
                +{rec.order.items.length - 1} produk lainnya
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "payment",
      header: "Pembayaran",
      sortKey: "payment",
      cellClassName: "whitespace-nowrap",
      render: (rec) => (
        <StatusBadge status={rec.order.payment.status} domain="payment" showDot={false} />
      ),
    },
    {
      key: "status",
      header: "Status Pesanan",
      sortKey: "status",
      cellClassName: "whitespace-nowrap",
      render: (rec) => <StatusBadge status={rec.order.status} domain="order" />,
    },
    {
      key: "amount",
      header: "Nilai Transaksi",
      sortKey: "amount",
      align: "right",
      numeric: true,
      cellClassName: "whitespace-nowrap",
      render: (rec) => (
        <div>
          <div className="font-medium text-slate-900">{formatCurrency(rec.totalAmount)}</div>
          {!rec.isPaid && (
            <div className="text-xs font-medium text-slate-600">Tidak masuk penjualan</div>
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
          className="text-xs font-medium text-blue-700 hover:underline"
        >
          Lihat Detail
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Laporan"
        description="Analisis performa penjualan, kontribusi produk dan kategori, serta distribusi aktivitas transaksi UPNVJ Press."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {period === "kustom" && (
              <div className="flex flex-wrap items-center gap-2">
                <DatePicker
                  value={customStart}
                  maxDate={customEnd || undefined}
                  allowClear={false}
                  placeholder="Dari tanggal"
                  onChange={(val) => {
                    if (val) {
                      setCustomStart(val);
                      setOrderPage(1);
                    }
                  }}
                  className="w-38"
                />
                <span className="text-xs font-normal text-slate-500">–</span>
                <DatePicker
                  value={customEnd}
                  minDate={customStart || undefined}
                  allowClear={false}
                  placeholder="Sampai tanggal"
                  align="end"
                  onChange={(val) => {
                    if (val) {
                      setCustomEnd(val);
                      setOrderPage(1);
                    }
                  }}
                  className="w-38"
                />
              </div>
            )}

            <Popover open={periodFilterOpen} onOpenChange={setPeriodFilterOpen}>
              <PopoverTrigger className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 shadow-xs transition-colors outline-none hover:border-slate-400 hover:bg-slate-50 focus-visible:border-blue-500 focus-visible:ring-3 focus-visible:ring-blue-500/20">
                <Calendar className="size-4 text-slate-600" />
                <span>{activePeriodLabel}</span>
                <ChevronDown
                  className={`size-3.5 text-slate-600 transition-transform ${
                    periodFilterOpen ? "rotate-180" : ""
                  }`}
                />
              </PopoverTrigger>

              <PopoverContent align="end" sideOffset={6} className="w-72 space-y-2.5 p-3.5">
                <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <div>
                    <h4 className="text-xs font-medium text-slate-900">Pilih Periode</h4>
                    <p className="mt-0.5 text-xs font-normal leading-4 text-slate-600">
                      Seluruh metrik dan grafik mengikuti periode ini.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!hasNonDefaultReportFilter}
                    onClick={handleResetReportFilters}
                    className="shrink-0 text-xs font-medium text-blue-700 hover:underline disabled:opacity-40 disabled:no-underline"
                  >
                    Reset
                  </button>
                </div>

                <div className="space-y-1">
                  {REPORT_PERIOD_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handlePeriodSelect(option.value)}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                        period === option.value
                          ? "bg-blue-50 font-medium text-blue-700"
                          : "font-medium text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>{option.label}</span>
                      {period === option.value && <Check className="size-3.5 text-blue-700" />}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        }
      />

      {/* Info Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/75 px-4 py-3 text-xs text-slate-800">
        <div className="flex items-center gap-2">
          <AlertCircle className="size-4 shrink-0 text-blue-700" />
          <p className="leading-5">
            Metrik <strong className="font-medium text-slate-900">Total Penjualan</strong> dan{" "}
            <strong className="font-medium text-slate-900">Performa Produk/Kategori</strong>{" "}
            hanya menghitung pesanan berbayar (pembayaran berhasil) yang dibuat pada rentang{" "}
            <strong className="font-medium text-slate-900">{dateRangeLabel}</strong>.
          </p>
        </div>
        {hasNonDefaultReportFilter && (
          <button
            type="button"
            onClick={handleResetReportFilters}
            className="shrink-0 font-medium text-blue-700 hover:underline"
          >
            Kembalikan ke 30 hari terakhir
          </button>
        )}
      </div>

      {/* Section 1: Ringkasan */}
      <section className="space-y-3" aria-labelledby="kpi-heading">
        <div>
          <h2 className="text-base font-medium leading-6 text-slate-900" id="kpi-heading">
            Ringkasan
          </h2>
          <p className="text-xs leading-5 text-slate-600">
            Ringkasan kinerja penjualan berdasarkan pesanan yang masuk pada periode {dateRangeLabel}.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <KpiStatCard
            label="Total Penjualan"
            value={formatCurrency(analytics.summary.totalSales)}
            helper={
              <>
                Dari <strong className="text-slate-900">{analytics.summary.paidOrders}</strong>{" "}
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
            iconTone="slate"
          />
          <KpiStatCard
            label="Pesanan Selesai"
            value={analytics.summary.completedOrders}
            helper={`${analytics.summary.completionRate}% tingkat penyelesaian dari total pesanan`}
            icon={Check}
            iconTone="emerald"
          />
          <KpiStatCard
            label="Rata-rata Nilai Pesanan"
            value={formatCurrency(analytics.summary.averageOrderValue)}
            helper="Rata-rata per transaksi dengan pembayaran berhasil"
            icon={TrendingUp}
            iconTone="amber"
          />
        </div>
      </section>

      {/* Section 2: Tren Penjualan */}
      <section className="space-y-3" aria-labelledby="trend-heading">
        <div>
          <h2 className="text-base font-medium leading-6 text-slate-900" id="trend-heading">
            Tren Penjualan
          </h2>
          <p className="text-xs leading-5 text-slate-600">
            Perkembangan nilai penjualan terbayar dan volume pesanan per {analytics.granularityLabel}.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SectionCard
            title="Perkembangan Nilai Penjualan"
            description="Akumulasi transaksi dengan pembayaran berhasil."
            headerAction={
              <span className="text-sm font-medium tabular-nums text-slate-900">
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
            description="Perbandingan seluruh pesanan dan transaksi terbayar."
            headerAction={
              <span className="text-sm font-medium tabular-nums text-slate-900">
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

      {/* Section 3: Performa Produk */}
      <section aria-labelledby="product-perf-heading">
        <SectionCard
          title="Performa Produk"
          description="Daftar produk berdasarkan kuantitas unit terjual dan nilai penjualan dari transaksi pembayaran berhasil."
          headerAction={
            <span className="text-xs font-medium tabular-nums text-slate-800">
              {analytics.summary.totalUnitsSold} unit terjual
            </span>
          }
          contentClassName="space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <DebouncedSearchInput
              key={searchResetKey}
              initialValue={productQuery}
              placeholder="Cari judul produk, kategori, atau ISBN..."
              onDebouncedChange={(val) => setProductQuery(val)}
              containerClassName="w-80 lg:w-96"
              className="h-9 text-xs"
            />

            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-medium text-slate-600">Urutkan:</span>
              {(
                [
                  { key: "sales", label: "Nilai Penjualan" },
                  { key: "units", label: "Unit Terjual" },
                  { key: "title", label: "Nama A–Z" },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => {
                    setProductSort(btn.key);
                    setProductSortDir(btn.key === "title" ? "asc" : "desc");
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs transition-colors ${
                    productSort === btn.key
                      ? "bg-blue-50 font-medium text-blue-700"
                      : "font-medium text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          <AdminDataTable
            columns={productColumns}
            data={visibleProducts}
            rowKey={(row) => row.title}
            sortField={productSort}
            sortDirection={productSortDir}
            onSort={handleSortProduct}
            emptyMessage="Produk tidak ditemukan. Ubah kata kunci pencarian produk untuk melihat daftar performa."
            striped
          />

          <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs text-slate-600">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tabular-nums">
                Menampilkan <strong className="font-medium text-slate-900">{visibleProducts.length}</strong> dari{" "}
                <strong className="font-medium text-slate-900">{analytics.productPerformance.length}</strong> produk
                katalog
              </span>
              <span className="font-medium tabular-nums text-slate-900">
                Akumulasi Penjualan Produk: {formatCurrency(analytics.summary.productSalesTotal)}
              </span>
            </div>
            {analytics.summary.totalSales !== analytics.summary.productSalesTotal && (
              <p className="text-right text-xs font-normal tabular-nums text-slate-600">
                Rekonsiliasi transaksi terbayar: Produk{" "}
                {formatCurrency(analytics.summary.productSalesTotal)} + Ongkir{" "}
                {formatCurrency(analytics.summary.totalShippingFee)} + Biaya layanan{" "}
                {formatCurrency(analytics.summary.totalAdminFee)}
                {analytics.summary.totalDiscount > 0
                  ? ` − Diskon ${formatCurrency(analytics.summary.totalDiscount)}`
                  : ""}{" "}
                = Total {formatCurrency(analytics.summary.totalSales)}
              </p>
            )}
          </div>
        </SectionCard>
      </section>

      {/* Section 4: Performa Kategori */}
      <section aria-labelledby="category-perf-heading">
        <SectionCard
          title="Performa Kategori"
          description="Total unit terjual, nilai penjualan, dan kontribusi setiap kategori."
          headerAction={
            <span className="text-xs font-medium tabular-nums text-slate-800">
              {analytics.categoryPerformance.length} kategori
            </span>
          }
          contentClassName="space-y-4"
        >
          <AdminDataTable
            columns={categoryColumns}
            data={sortedCategories}
            rowKey={(cat) => cat.category}
            sortField={categorySort}
            sortDirection={categorySortDir}
            onSort={handleSortCategory}
            emptyMessage="Belum ada data kategori."
            striped
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600">
            <span className="tabular-nums">
              Total <strong className="font-medium text-slate-900">{analytics.summary.totalUnitsSold}</strong>{" "}
              unit terjual
            </span>
            <span className="font-medium tabular-nums text-slate-900">
              Total Kontribusi: {analytics.summary.productSalesTotal > 0 ? "100%" : "0%"} (
              {formatCurrency(analytics.summary.productSalesTotal)})
            </span>
          </div>
        </SectionCard>
      </section>

      {/* Section 5: Daftar Pesanan pada Periode Laporan */}
      <section aria-labelledby="report-orders-heading">
        <SectionCard
          title="Daftar Pesanan pada Periode Laporan"
          description="Telusuri detail pesanan dan produk yang membentuk metrik laporan pada filter aktif."
          headerAction={
            selectedStatusFilter !== "Semua" ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedStatusFilter("Semua");
                  setOrderPage(1);
                }}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Tampilkan Semua Status
              </button>
            ) : undefined
          }
          contentClassName="space-y-4"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-slate-700">Filter Status Pesanan:</span>
            <button
              type="button"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                selectedStatusFilter === "Semua"
                  ? "border-blue-300 bg-blue-50 font-medium text-blue-800"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
              onClick={() => {
                setSelectedStatusFilter("Semua");
                setOrderPage(1);
              }}
            >
              <span>Semua Status</span>
              <strong className="font-medium tabular-nums">
                {analytics.summary.totalOrders}
              </strong>
            </button>
            {ALL_ORDER_STATUSES.map((status) => {
              const count =
                analytics.statusDistribution.find((row) => row.status === status)?.count ?? 0;
              const dotColor =
                status === "Selesai"
                  ? "bg-emerald-600"
                  : status === "Menunggu Pembayaran"
                    ? "bg-amber-600"
                    : status === "Menunggu Pengiriman"
                      ? "bg-blue-600"
                      : status === "Sedang Dikirim"
                        ? "bg-purple-600"
                        : "bg-rose-600";

              return (
                <button
                  key={status}
                  type="button"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    selectedStatusFilter === status
                      ? "border-blue-300 bg-blue-50 font-medium text-blue-800"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                  onClick={() => {
                    setSelectedStatusFilter(status);
                    setOrderPage(1);
                  }}
                >
                  <span className={`size-1.5 rounded-full ${dotColor}`} />
                  <span>{status}</span>
                  <strong className="font-medium tabular-nums">{count}</strong>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <DebouncedSearchInput
              key={`order-${searchResetKey}`}
              initialValue={orderSearch}
              placeholder="Cari nomor pesanan, pembeli, atau judul produk..."
              onDebouncedChange={(val) => {
                setOrderSearch(val);
                setOrderPage(1);
              }}
              containerClassName="w-80 lg:w-96"
              className="h-9 text-xs"
            />
            <span className="text-xs font-medium tabular-nums text-slate-700">
              {filteredOrderRecords.length} pesanan sesuai filter
            </span>
          </div>

          <AdminDataTable
            columns={orderColumns}
            data={paginatedOrderRecords}
            rowKey={(rec) => rec.order.id}
            sortField={orderSort}
            sortDirection={orderSortDir}
            onSort={handleSortOrder}
            emptyMessage="Tidak ada pesanan pada filter ini. Sesuaikan periode, pencarian, atau filter status."
            striped
          />

          <AdminPagination
            showingCount={paginatedOrderRecords.length}
            totalCount={filteredOrderRecords.length}
            itemLabel="pesanan"
            currentPage={safeOrderPage}
            totalPages={totalOrderPages}
            pageSize={orderPageSize}
            onPageChange={setOrderPage}
          />
        </SectionCard>
      </section>

      {/* Modal Detail Performa Produk */}
      {selectedProductModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          role="presentation"
          onClick={() => setSelectedProductModal(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-2xl"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-medium text-slate-900">
                  Detail Performa &amp; Informasi Produk
                </h3>
                <p className="text-xs text-slate-600">
                  Ringkasan produk berdasarkan pesanan pada periode {dateRangeLabel}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProductModal(null)}
                className="rounded-md p-1 text-lg leading-none text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Tutup detail produk"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-white">
                  <BookCover
                    src={selectedProductModal.cover}
                    alt={selectedProductModal.title}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <StatusBadge
                    status={selectedProductModal.catalogStatus}
                    domain="product"
                    showDot={false}
                  />
                  <p className="line-clamp-2 text-sm font-medium text-slate-900">
                    {selectedProductModal.title}
                  </p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 text-xs text-slate-600">
                    <div>
                      Kategori:{" "}
                      <strong className="text-slate-900">{selectedProductModal.category}</strong>
                    </div>
                    <div>
                      ISBN:{" "}
                      <strong className="tabular-nums text-slate-900">
                        {selectedProductModal.isbn}
                      </strong>
                    </div>
                    <div>
                      Harga:{" "}
                      <strong className="tabular-nums text-slate-900">
                        {formatCurrency(selectedProductModal.unitPrice)}
                      </strong>
                    </div>
                    <div>
                      Tahun:{" "}
                      <strong className="tabular-nums text-slate-900">
                        {selectedCatalogProduct?.publicationYear ?? "—"}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-xs text-slate-600">Unit Terjual</div>
                  <div className="mt-0.5 text-base font-medium tabular-nums text-slate-900">
                    {selectedProductModal.unitsSold} unit
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-xs text-slate-600">Total Penjualan</div>
                  <div className="mt-0.5 text-base font-medium tabular-nums text-slate-900">
                    {formatCurrency(selectedProductModal.totalSales)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-xs text-slate-600">Kontribusi</div>
                  <div className="mt-0.5 text-base font-medium tabular-nums text-blue-700">
                    {formatPctId(selectedProductModal.contributionPct)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-slate-900">
                  Pesanan yang Memuat Produk Ini ({selectedProductOrders.length})
                </h4>
                {selectedProductOrders.length > 0 ? (
                  <div className="max-h-48 divide-y divide-slate-200 overflow-y-auto rounded-lg border border-slate-200">
                    {selectedProductOrders.map((rec) => {
                      const item = rec.order.items.find(
                        (it) => it.title.toLowerCase() === selectedProductModal.title.toLowerCase()
                      );
                      const qty = item?.quantity ?? 0;
                      const sub = (item?.unitPrice ?? selectedProductModal.unitPrice) * qty;
                      return (
                        <div key={rec.order.id} className="flex items-center justify-between p-2.5">
                          <div>
                            <strong className="font-mono font-medium text-slate-900">
                              {rec.order.id}
                            </strong>
                            <p className="text-xs text-slate-600">
                              {rec.order.buyer.name} • {formatOrderDate(rec.basisTimestamp)} WIB
                            </p>
                          </div>
                          <div className="flex items-center gap-3 text-right">
                            <div>
                              <p className="font-medium tabular-nums text-slate-900">
                                {formatCurrency(sub)}
                              </p>
                              <span className="text-xs tabular-nums text-slate-600">
                                {qty} unit
                              </span>
                            </div>
                            <Link
                              href={`/admin/orders/${rec.order.orderNumber || rec.order.id}?from=reports`}
                              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                            >
                              Detail
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-slate-600">
                    Belum ada pesanan untuk produk ini pada periode yang dipilih.
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedProductModal(null)}
                className="border-slate-300 text-xs font-medium text-slate-700"
              >
                Tutup
              </Button>
              {selectedProductModal.productId !== null && (
                <Link
                  href={`/admin/products/${selectedCatalogProduct?.slug || selectedProductModal.productId}/edit`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-600 px-3 text-xs font-medium text-white transition-colors hover:bg-blue-700"
                >
                  <ExternalLink className="size-3.5" />
                  Lihat di Kelola Produk
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
