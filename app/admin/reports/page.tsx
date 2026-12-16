"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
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
import { Button, buttonVariants } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SectionCard } from "@/components/ui/section-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
    period === "kustom"
      ? "Custom"
      : (REPORT_PERIOD_OPTIONS.find((item) => item.value === period)?.label ?? "30 Hari Terakhir");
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

  const [orderPageSize, setOrderPageSize] = useState(15);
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
      cellClassName: "max-w-[175px]",
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="relative size-10 shrink-0 overflow-hidden rounded border border-border bg-muted">
            <BookCover
              src={row.cover}
              alt={row.title}
              fill
              sizes="40px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setSelectedProductModal(row)}
              className="line-clamp-1 text-left text-sm font-normal text-foreground underline-offset-4 hover:underline"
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
      cellClassName: "whitespace-nowrap text-foreground",
      render: (row) => row.category,
    },
    {
      key: "unitPrice",
      header: "Harga",
      sortKey: "unitPrice",
      align: "right",
      numeric: true,
      cellClassName: "whitespace-nowrap font-normal text-foreground",
      render: (row) => formatCurrency(row.unitPrice),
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
          onClick={() => setSelectedProductModal(row)}
        >
          Lihat Detail
        </Button>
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
          <p className="font-normal text-foreground">{cat.category}</p>
          <p className="text-xs tabular-nums text-foreground">{cat.productCount} produk katalog</p>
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

  const orderColumns: AdminTableColumn<ReportOrderRecord>[] = [
    {
      key: "id",
      header: "No. Pesanan",
      sortKey: "id",
      cellClassName: "whitespace-nowrap",
      render: (rec) => (
        <Link
          href={`/admin/orders/${rec.order.orderNumber || rec.order.id}?from=reports`}
          title={rec.order.id}
          className="font-mono text-xs font-normal text-foreground underline-offset-4 hover:underline"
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
      cellClassName: "max-w-[110px]",
      render: (rec) => (
        <div className="min-w-0">
          <p className="truncate font-normal text-foreground">{rec.order.buyer.name}</p>
          <p className="truncate text-xs text-foreground">{rec.order.buyer.email}</p>
        </div>
      ),
    },
    {
      key: "product",
      header: "Produk",
      cellClassName: "max-w-[118px]",
      render: (rec) => {
        const firstItem = rec.order.items[0];
        return (
          <div className="min-w-0">
            <button
              type="button"
              className="line-clamp-1 text-left font-normal text-foreground underline-offset-4 hover:underline"
              title={`Lihat detail produk ${firstItem.title}`}
              onClick={() => openProductDetailByTitle(firstItem.title)}
            >
              {firstItem.title}
            </button>
            {rec.order.items.length > 1 && (
              <p className="text-xs text-foreground">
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
        <StatusBadge status={rec.order.payment.status} domain="payment" showDot={false} />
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
          <div className="font-normal text-foreground">{formatCurrency(rec.totalAmount)}</div>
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
          className={buttonVariants({ variant: "outline", size: "sm", className: "font-normal" })}
        >
          Detail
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
            <Popover open={periodFilterOpen} onOpenChange={setPeriodFilterOpen}>
              <PopoverTrigger className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium text-foreground shadow-xs transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30">
                <Calendar className="size-4 text-foreground" />
                <span>{activePeriodLabel}</span>
                <ChevronDown
                  className={`size-3.5 text-foreground/70 transition-transform ${
                    periodFilterOpen ? "rotate-180" : ""
                  }`}
                />
              </PopoverTrigger>

              <PopoverContent align="end" sideOffset={6} className="w-80 space-y-3 p-3.5">
                <div className="flex items-start justify-between gap-2 border-b border-border pb-2.5">
                  <div>
                    <h4 className="text-xs font-semibold text-foreground">Pilih Periode</h4>
                    <p className="mt-0.5 text-xs font-normal leading-4 text-muted-foreground">
                      Periode analisis metrik &amp; grafik.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    disabled={!hasNonDefaultReportFilter}
                    onClick={handleResetReportFilters}
                    className="shrink-0"
                  >
                    Reset
                  </Button>
                </div>

                {/* Kelompok 1: By Template */}
                <div className="space-y-1.5">
                  <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-foreground">
                    By Template
                  </p>
                  <div className="space-y-1">
                    {REPORT_PERIOD_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handlePeriodSelect(option.value)}
                        className={`flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm transition-colors ${
                          period === option.value
                            ? "bg-accent font-medium text-accent-foreground"
                            : "font-normal text-foreground hover:bg-accent/60"
                        }`}
                      >
                        <span>{option.label}</span>
                        {period === option.value && <Check className="size-3.5 text-foreground" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Kelompok 2: Custom */}
                <div className="space-y-2.5 border-t border-border pt-2.5">
                  <button
                    type="button"
                    onClick={() => handlePeriodSelect("kustom")}
                    className={`flex w-full items-center justify-between rounded-sm px-1 py-1 text-left text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                      period === "kustom" ? "text-foreground" : "text-foreground hover:text-foreground/80"
                    }`}
                  >
                    <span>Custom</span>
                    {period === "kustom" && <Check className="size-3.5 text-foreground" />}
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <span className="block text-xs font-medium text-foreground">
                        Dari Tanggal
                      </span>
                      <DatePicker
                        value={customStart}
                        maxDate={customEnd || undefined}
                        allowClear={false}
                        placeholder="Pilih tanggal"
                        onChange={(val) => {
                          if (val) {
                            setCustomStart(val);
                            setPeriod("kustom");
                            setOrderPage(1);
                          }
                        }}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="block text-xs font-medium text-foreground">
                        Sampai Tanggal
                      </span>
                      <DatePicker
                        value={customEnd}
                        minDate={customStart || undefined}
                        allowClear={false}
                        placeholder="Pilih tanggal"
                        align="end"
                        onChange={(val) => {
                          if (val) {
                            setCustomEnd(val);
                            setPeriod("kustom");
                            setOrderPage(1);
                          }
                        }}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        }
      />

      {/* Section 1: Ringkasan */}
      <section className="space-y-3" aria-labelledby="kpi-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold leading-6 text-foreground" id="kpi-heading">
              Ringkasan ({dateRangeLabel})
            </h2>
          </div>
          {hasNonDefaultReportFilter && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleResetReportFilters}
            >
              Kembalikan ke 30 hari terakhir
            </Button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <KpiStatCard
            label="Total Penjualan"
            value={formatCurrency(analytics.summary.totalSales)}
            helper={
              <>
                Dari <span className="font-medium text-foreground">{analytics.summary.paidOrders}</span>{" "}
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

      {/* Section 2: Tren Penjualan */}
      <section className="space-y-3" aria-labelledby="trend-heading">
        <div>
          <h2 className="text-base font-semibold leading-6 text-foreground" id="trend-heading">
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

      {/* Section 3: Performa Produk */}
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
          <div className="flex flex-wrap items-center justify-between gap-4">
            <DebouncedSearchInput
              key={searchResetKey}
              initialValue={productQuery}
              placeholder="Cari judul produk, kategori, atau ISBN..."
              onDebouncedChange={(val) => setProductQuery(val)}
              containerClassName="w-72 lg:w-80"
            />

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-foreground">Urutkan:</span>
              <Select
                value={productSort}
                items={{
                  sales: "Nilai Penjualan",
                  units: "Unit Terjual",
                  title: "Nama A–Z",
                }}
                onValueChange={(val) => {
                  const nextSort = (val || "sales") as "sales" | "units" | "title";
                  setProductSort(nextSort);
                  setProductSortDir(nextSort === "title" ? "asc" : "desc");
                }}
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
          </div>

          <AdminDataTable
            columns={productColumns}
            data={visibleProducts}
            rowKey={(row) => row.title}
            sortField={productSort}
            sortDirection={productSortDir}
            onSort={handleSortProduct}
            emptyMessage="Produk tidak ditemukan. Ubah kata kunci pencarian produk untuk melihat daftar performa."
            className="[&_th]:px-2 [&_td]:px-2"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Menampilkan <strong className="font-medium text-foreground">{visibleProducts.length}</strong> dari{" "}
              <strong className="font-medium text-foreground">{analytics.productPerformance.length}</strong> produk
            </span>
            <span className="font-medium tabular-nums text-foreground">
              Akumulasi Penjualan Produk: {formatCurrency(analytics.summary.productSalesTotal)}
            </span>
          </div>
        </SectionCard>
      </section>

      {/* Section 4: Performa Kategori */}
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
            columns={categoryColumns}
            data={sortedCategories}
            rowKey={(cat) => cat.category}
            sortField={categorySort}
            sortDirection={categorySortDir}
            onSort={handleSortCategory}
            emptyMessage="Belum ada data kategori."
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Total <strong className="font-medium text-foreground">{analytics.summary.totalUnitsSold}</strong>{" "}
              unit terjual
            </span>
            <span className="font-medium tabular-nums text-foreground">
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
          description="Rincian pesanan yang membentuk metrik laporan pada filter aktif."
          headerAction={
            selectedStatusFilter !== "Semua" ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSelectedStatusFilter("Semua");
                  setOrderPage(1);
                }}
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
                selectedStatusFilter === "Semua"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-accent"
              }`}
              onClick={() => {
                setSelectedStatusFilter("Semua");
                setOrderPage(1);
              }}
            >
              <span>Semua Status</span>
              <span className="tabular-nums opacity-80">{analytics.summary.totalOrders}</span>
            </button>
            {ALL_ORDER_STATUSES.map((status) => {
              const count =
                analytics.statusDistribution.find((row) => row.status === status)?.count ?? 0;

              return (
                <button
                  key={status}
                  type="button"
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    selectedStatusFilter === status
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:bg-accent"
                  }`}
                  onClick={() => {
                    setSelectedStatusFilter(status);
                    setOrderPage(1);
                  }}
                >
                  <span>{status}</span>
                  <span className="tabular-nums opacity-80">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <DebouncedSearchInput
              key={`order-${searchResetKey}`}
              initialValue={orderSearch}
              placeholder="Cari pesanan, pembeli, atau judul..."
              onDebouncedChange={(val) => {
                setOrderSearch(val);
                setOrderPage(1);
              }}
              containerClassName="w-72 lg:w-80"
            />
          </div>

          <AdminDataTable
            columns={orderColumns}
            data={paginatedOrderRecords}
            rowKey={(rec) => rec.order.id}
            sortField={orderSort}
            sortDirection={orderSortDir}
            onSort={handleSortOrder}
            emptyMessage="Tidak ada pesanan pada filter ini. Sesuaikan periode, pencarian, atau filter status."
            className="[&_th]:px-2 [&_td]:px-2"
          />

          <AdminPagination
            showingCount={paginatedOrderRecords.length}
            totalCount={filteredOrderRecords.length}
            itemLabel="pesanan"
            currentPage={safeOrderPage}
            totalPages={totalOrderPages}
            pageSize={orderPageSize}
            onPageChange={setOrderPage}
            onPageSizeChange={(next) => {
              setOrderPageSize(next);
              setOrderPage(1);
            }}
          />
        </SectionCard>
      </section>

      {/* Modal Detail Performa Produk */}
      {selectedProductModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="presentation"
          onClick={() => setSelectedProductModal(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  Detail Performa &amp; Informasi Produk
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Periode {dateRangeLabel}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProductModal(null)}
                className="rounded-md p-1 text-lg leading-none text-muted-foreground hover:bg-accent hover:text-foreground"
                aria-label="Tutup detail produk"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex gap-3 rounded-lg border border-border bg-muted/30 p-3">
                <div className="relative size-16 shrink-0 overflow-hidden rounded border border-border bg-background">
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
                  <p className="line-clamp-2 text-sm font-medium text-foreground">
                    {selectedProductModal.title}
                  </p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
                    <div>
                      Kategori:{" "}
                      <strong className="font-medium text-foreground">{selectedProductModal.category}</strong>
                    </div>
                    <div>
                      ISBN:{" "}
                      <strong className="font-medium tabular-nums text-foreground">
                        {selectedProductModal.isbn}
                      </strong>
                    </div>
                    <div>
                      Harga:{" "}
                      <strong className="font-medium tabular-nums text-foreground">
                        {formatCurrency(selectedProductModal.unitPrice)}
                      </strong>
                    </div>
                    <div>
                      Tahun:{" "}
                      <strong className="font-medium tabular-nums text-foreground">
                        {selectedCatalogProduct?.publicationYear ?? "—"}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-border p-3">
                  <div className="text-xs text-muted-foreground">Unit Terjual</div>
                  <div className="mt-1 text-base font-bold tabular-nums text-foreground">
                    {selectedProductModal.unitsSold} unit
                  </div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-xs text-muted-foreground">Total Penjualan</div>
                  <div className="mt-1 text-base font-bold tabular-nums text-foreground">
                    {formatCurrency(selectedProductModal.totalSales)}
                  </div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-xs text-muted-foreground">Kontribusi</div>
                  <div className="mt-1 text-base font-bold tabular-nums text-foreground">
                    {formatPctId(selectedProductModal.contributionPct)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-foreground">
                  Pesanan yang Memuat Produk Ini ({selectedProductOrders.length})
                </h4>
                {selectedProductOrders.length > 0 ? (
                  <div className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                    {selectedProductOrders.map((rec) => {
                      const item = rec.order.items.find(
                        (it) => it.title.toLowerCase() === selectedProductModal.title.toLowerCase()
                      );
                      const qty = item?.quantity ?? 0;
                      const sub = (item?.unitPrice ?? selectedProductModal.unitPrice) * qty;
                      return (
                        <div key={rec.order.id} className="flex items-center justify-between p-2.5">
                          <div>
                            <strong className="font-mono font-medium text-foreground">
                              {rec.order.orderNumber || rec.order.id}
                            </strong>
                            <p className="text-xs text-muted-foreground">
                              {rec.order.buyer.name} • {formatOrderDate(rec.basisTimestamp)} WIB
                            </p>
                          </div>
                          <div className="flex items-center gap-3 text-right">
                            <div>
                              <p className="font-medium tabular-nums text-foreground">
                                {formatCurrency(sub)}
                              </p>
                              <span className="text-xs tabular-nums text-muted-foreground">
                                {qty} unit
                              </span>
                            </div>
                            <Link
                              href={`/admin/orders/${rec.order.orderNumber || rec.order.id}?from=reports`}
                              className="inline-flex h-8 items-center rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                            >
                              Detail
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-muted-foreground">
                    Belum ada pesanan untuk produk ini pada periode yang dipilih.
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedProductModal(null)}
              >
                Tutup
              </Button>
              {selectedProductModal.productId !== null && (
                <Link
                  href={`/admin/products/${selectedCatalogProduct?.slug || selectedProductModal.productId}/edit`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                >
                  <ExternalLink className="size-4" />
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
