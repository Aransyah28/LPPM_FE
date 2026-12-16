"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  BarChart2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RotateCcw,
  Search,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ALL_ORDER_STATUSES,
  REPORT_PERIOD_OPTIONS,
  REPORT_REFERENCE_DATE,
  buildReportAnalytics,
  formatCompactRupiah,
  formatCurrency,
  formatDateRangeLabel,
  formatOrderDate,
  formatOrderDateParts,
  formatPctId,
  resolveReportDateRange,
  type OrderStatus,
  type ProductPerformanceRow,
  type PrototypeOrder,
  type ReportCatalogCategory,
  type ReportCatalogProduct,
  type ReportPeriodPreset,
  type TrendBucket,
} from "@/lib/report-utils";
import { useCatalogStore } from "@/stores/catalog-store";
import { useOrderStore } from "@/stores/order-store";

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
          customStart: parsed.customStart || "2025-05-10",
          customEnd: parsed.customEnd || REPORT_REFERENCE_DATE,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    period: "30-hari",
    customStart: "2025-05-10",
    customEnd: REPORT_REFERENCE_DATE,
  };
}

/* ───────────────────────────────────────────────────────────
   1. KOMPONEN GRAFIK PERKEMBANGAN NILAI PENJUALAN (RESMI PROTOTYPE)
   ─────────────────────────────────────────────────────────── */
function SalesValueTrendChart({
  buckets,
  granularityLabel,
}: {
  buckets: TrendBucket[];
  granularityLabel: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const maxSales = Math.max(0, ...buckets.map((bucket) => bucket.salesValue));
  const ceiling = maxSales > 0 ? Math.ceil(maxSales / 250_000) * 250_000 : 1_000_000;

  const svgWidth = Math.max(560, buckets.length * 84 + 82);
  const svgHeight = 210;
  const padLeft = 68;
  const padRight = 24;
  const padTop = 18;
  const padBottom = 34;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const points = buckets.map((bucket, index) => {
    const x =
      buckets.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (index / Math.max(1, buckets.length - 1)) * plotWidth;
    const y = padTop + plotHeight - (ceiling > 0 ? (bucket.salesValue / ceiling) * plotHeight : 0);
    return { x, y, bucket, index };
  });

  const linePath = points
    .map((point, idx) => `${idx === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotHeight).toFixed(
          1,
        )} L ${points[0].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
      : "";

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(ceiling * ratio),
    y: padTop + plotHeight - ratio * plotHeight,
  }));

  const activePoint =
    activeIndex !== null && points[activeIndex]
      ? points[activeIndex]
      : points.reduce<(typeof points)[number] | null>(
          (best, cur) => (!best || cur.bucket.salesValue >= best.bucket.salesValue ? cur : best),
          null,
        );

  return (
    <div className="space-y-3">
      {/* Readout Header Card */}
      <div className="rounded-lg bg-blue-50/70 p-3 text-xs text-slate-700 transition-all border border-blue-100">
        {activePoint ? (
          <>
            <span className="text-[11px] text-slate-500 block">
              {activeIndex !== null ? "Periode dipilih" : `Puncak per ${granularityLabel}`}:{" "}
              <strong className="text-slate-800 font-semibold">{activePoint.bucket.tooltipRange}</strong>
            </span>
            <span className="mt-0.5 flex items-center gap-2 text-base font-bold text-blue-600">
              {formatCurrency(activePoint.bucket.salesValue)}
              <small className="text-xs font-normal text-slate-500">
                • {activePoint.bucket.paidOrderCount} transaksi terbayar
              </small>
            </span>
          </>
        ) : (
          <span className="text-slate-500">Belum ada data pada rentang ini.</span>
        )}
      </div>

      {/* SVG Canvas Scrollable Wrap */}
      <div className="overflow-x-auto pb-1">
        <svg
          className="w-full h-auto min-w-[540px] overflow-visible select-none"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label="Grafik perkembangan nilai penjualan"
          onMouseLeave={() => setActiveIndex(null)}
        >
          <defs>
            <linearGradient id="salesAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Grid lines & Y-axis labels */}
          {yTicks.map((tick) => (
            <g key={tick.value}>
              <line
                className="stroke-slate-100 stroke-dasharray-[3_3]"
                x1={padLeft}
                x2={svgWidth - padRight}
                y1={tick.y}
                y2={tick.y}
                stroke="#f1f5f9"
                strokeDasharray="3 3"
              />
              <text
                className="fill-slate-400 text-[10px]"
                x={padLeft - 8}
                y={tick.y + 3.5}
                textAnchor="end"
              >
                {formatCompactRupiah(tick.value).replace(/^Rp\s+/, "Rp")}
              </text>
            </g>
          ))}

          {/* Area & Stroke */}
          {areaPath && <path d={areaPath} fill="url(#salesAreaFill)" />}
          {linePath && <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2.5" />}

          {/* Vertical Guide Line on Hover */}
          {activePoint && activeIndex !== null && (
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={padTop}
              y2={padTop + plotHeight}
              stroke="#94a3b8"
              strokeOpacity={0.35}
              strokeDasharray="2 2"
              strokeWidth="1.5"
            />
          )}

          {/* Interactive Points & X-Labels */}
          {points.map((point) => {
            const isHovered = activeIndex === point.index;
            const hitWidth = Math.max(24, plotWidth / Math.max(1, points.length));
            return (
              <g key={point.bucket.key}>
                <text
                  className={`text-[10px] transition-colors ${
                    isHovered ? "fill-slate-900 font-bold" : "fill-slate-400"
                  }`}
                  x={point.x}
                  y={svgHeight - 10}
                  textAnchor="middle"
                >
                  {point.bucket.label}
                </text>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isHovered ? 5.5 : 3.5}
                  fill="#ffffff"
                  stroke="#2563eb"
                  strokeWidth={isHovered ? 3 : 2}
                  className="transition-all"
                />
                <rect
                  className="cursor-pointer fill-transparent"
                  x={point.x - hitWidth / 2}
                  y={padTop}
                  width={hitWidth}
                  height={plotHeight + 24}
                  tabIndex={0}
                  aria-label={`${point.bucket.tooltipRange}: ${formatCurrency(
                    point.bucket.salesValue,
                  )} dari ${point.bucket.paidOrderCount} transaksi terbayar`}
                  onMouseEnter={() => setActiveIndex(point.index)}
                  onFocus={() => setActiveIndex(point.index)}
                  onClick={() => setActiveIndex(point.index)}
                  onBlur={() => setActiveIndex(null)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/* ───────────────────────────────────────────────────────────
   2. KOMPONEN GRAFIK JUMLAH PESANAN (RESMI PROTOTYPE)
   ─────────────────────────────────────────────────────────── */
function OrderVolumeTrendChart({
  buckets,
  granularityLabel,
}: {
  buckets: TrendBucket[];
  granularityLabel: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const maxOrders = Math.max(0, ...buckets.map((bucket) => bucket.orderCount));
  const ceiling = maxOrders > 0 ? Math.max(4, Math.ceil(maxOrders / 2) * 2) : 4;

  const svgWidth = Math.max(560, buckets.length * 84 + 62);
  const svgHeight = 210;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 18;
  const padBottom = 34;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(ceiling * ratio),
    y: padTop + plotHeight - ratio * plotHeight,
  }));
  const uniqueTicks = yTicks.filter(
    (tick, idx, arr) => idx === 0 || tick.value !== arr[idx - 1].value,
  );

  const slotWidth = plotWidth / Math.max(1, buckets.length);
  const barWidth = Math.min(34, Math.max(14, slotWidth * 0.56));
  const activeBucket =
    activeIndex !== null && buckets[activeIndex]
      ? buckets[activeIndex]
      : buckets.reduce<TrendBucket | null>(
          (best, cur) => (!best || cur.orderCount >= best.orderCount ? cur : best),
          null,
        );

  return (
    <div className="space-y-3">
      {/* Readout Header Card */}
      <div className="rounded-lg bg-blue-50/70 p-3 text-xs text-slate-700 transition-all border border-blue-100">
        {activeBucket ? (
          <>
            <span className="text-[11px] text-slate-500 block">
              {activeIndex !== null ? "Periode dipilih" : `Volume tertinggi per ${granularityLabel}`}:{" "}
              <strong className="text-slate-800 font-semibold">{activeBucket.tooltipRange}</strong>
            </span>
            <span className="mt-0.5 flex items-center gap-2 text-base font-bold text-blue-600">
              {activeBucket.orderCount} pesanan
              <small className="text-xs font-normal text-slate-500">
                • {activeBucket.paidOrderCount} pembayaran berhasil
              </small>
            </span>
          </>
        ) : (
          <span className="text-slate-500">Belum ada data pada rentang ini.</span>
        )}
      </div>

      {/* SVG Canvas Scrollable Wrap */}
      <div className="overflow-x-auto pb-1">
        <svg
          className="w-full h-auto min-w-[540px] overflow-visible select-none"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label="Grafik jumlah pesanan berdasarkan periode"
          onMouseLeave={() => setActiveIndex(null)}
        >
          {uniqueTicks.map((tick) => (
            <g key={tick.value}>
              <line
                className="stroke-slate-100"
                x1={padLeft}
                x2={svgWidth - padRight}
                y1={tick.y}
                y2={tick.y}
                stroke="#f1f5f9"
                strokeDasharray="3 3"
              />
              <text
                className="fill-slate-400 text-[10px]"
                x={padLeft - 8}
                y={tick.y + 3.5}
                textAnchor="end"
              >
                {tick.value}
              </text>
            </g>
          ))}

          {buckets.map((bucket, index) => {
            const centerX = padLeft + slotWidth * index + slotWidth / 2;
            const totalBarHeight = (bucket.orderCount / ceiling) * plotHeight;
            const paidBarHeight = (bucket.paidOrderCount / ceiling) * plotHeight;
            const totalY = padTop + plotHeight - totalBarHeight;
            const paidY = padTop + plotHeight - paidBarHeight;
            const isHovered = activeIndex === index;
            return (
              <g key={bucket.key}>
                {bucket.orderCount > 0 && (
                  <rect
                    className={`transition-all ${isHovered ? "fill-slate-300" : "fill-slate-200"}`}
                    x={centerX - barWidth / 2}
                    y={totalY}
                    width={barWidth}
                    height={Math.max(2, totalBarHeight)}
                    rx={3}
                  />
                )}
                {bucket.paidOrderCount > 0 && (
                  <rect
                    className={`transition-all ${isHovered ? "fill-blue-700" : "fill-blue-600"}`}
                    x={centerX - barWidth / 2}
                    y={paidY}
                    width={barWidth}
                    height={Math.max(2, paidBarHeight)}
                    rx={3}
                  />
                )}
                <text
                  className={`text-[10px] transition-colors ${
                    isHovered ? "fill-slate-900 font-bold" : "fill-slate-400"
                  }`}
                  x={centerX}
                  y={svgHeight - 10}
                  textAnchor="middle"
                >
                  {bucket.label}
                </text>
                <rect
                  className="cursor-pointer fill-transparent"
                  x={padLeft + slotWidth * index}
                  y={padTop}
                  width={slotWidth}
                  height={plotHeight + 24}
                  tabIndex={0}
                  aria-label={`${bucket.tooltipRange}: ${bucket.orderCount} total pesanan, ${bucket.paidOrderCount} pembayaran berhasil`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => setActiveIndex(index)}
                  onBlur={() => setActiveIndex(null)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-5 pt-1 text-xs text-slate-500">
        <span className="flex items-center gap-2">
          <i className="size-2.5 rounded-xs bg-blue-600 inline-block" />
          Pembayaran berhasil
        </span>
        <span className="flex items-center gap-2">
          <i className="size-2.5 rounded-xs bg-slate-200 inline-block" />
          Belum / gagal bayar
        </span>
      </div>
    </div>
  );
}

/* ───────────────────────────────────────────────────────────
   3. HALAMAN UTAMA LAPORAN
   ─────────────────────────────────────────────────────────── */
export default function LaporanPage() {
  const storeBooks = useCatalogStore((s) => s.books);
  const storeCategories = useCatalogStore((s) => s.categories);
  const storeOrders = useOrderStore((s) => s.orders);

  const fetchAdminBooks = useCatalogStore((s) => s.fetchAdminBooks);
  const fetchCategories = useCatalogStore((s) => s.fetchCategories);
  const fetchAdminOrders = useOrderStore((s) => s.fetchAdminOrders);

  useEffect(() => {
    void fetchAdminBooks();
    void fetchCategories();
    void fetchAdminOrders();
  }, [fetchAdminBooks, fetchCategories, fetchAdminOrders]);

  const REPORT_CATALOG_PRODUCTS: ReportCatalogProduct[] = useMemo(
    () =>
      storeBooks.map((b, idx) => ({
        id: Number(b.id) || idx + 1,
        title: b.judul,
        category: b.kategori,
        isbn: b.isbn || "-",
        publicationYear: Number(b.tahunTerbit) || 2025,
        price: b.harga,
        status:
          b.status === "published"
            ? "Published"
            : b.status === "archived"
              ? "Archived"
              : "Draft",
        updated: b.terakhirDiubah || "2025-06-04",
        cover: b.coverUrl || "/books/book-1.webp",
      })),
    [storeBooks]
  );

  const REPORT_CATALOG_CATEGORIES: ReportCatalogCategory[] = useMemo(
    () =>
      storeCategories.map((c, idx) => ({
        id: Number(c.id) || idx + 1,
        name: c.nama,
        description: c.deskripsi,
      })),
    [storeCategories]
  );

  const PROTOTYPE_ORDERS: PrototypeOrder[] = useMemo(
    () =>
      storeOrders.map((o) => ({
        id: o.id,
        orderedAt: o.createdAt,
        buyer: {
          name: o.customerName || o.address?.namaPenerima || "Pembeli",
          email: o.customerEmail || "pembeli@example.com",
        },
        items: o.items.map((item) => ({
          bookId: item.bookId,
          title: o.firstProductTitle || `Buku #${item.bookId}`,
          unitPrice: item.hargaSnapshot,
          quantity: item.qty,
          image: "/books/book-1.webp",
        })),
        payment: {
          status:
            o.status === "selesai" ||
            o.status === "sedang_dikirim" ||
            o.status === "menunggu_pengiriman" ||
            o.status === "paid"
              ? "Berhasil"
              : o.status === "gagal"
                ? "Gagal"
                : "Belum dibayar",
        },
        status:
          o.status === "selesai"
            ? "Selesai"
            : o.status === "sedang_dikirim"
              ? "Sedang Dikirim"
              : o.status === "menunggu_pengiriman" || o.status === "paid"
                ? "Menunggu Pengiriman"
                : o.status === "gagal"
                  ? "Gagal"
                  : "Menunggu Pembayaran",
      })),
    [storeOrders]
  );

  const initialFilter = useMemo(() => loadStoredFilters(), []);
  const [period, setPeriod] = useState<ReportPeriodPreset>(initialFilter.period);
  const [customStart, setCustomStart] = useState(initialFilter.customStart);
  const [customEnd, setCustomEnd] = useState(initialFilter.customEnd);
  const [periodFilterOpen, setPeriodFilterOpen] = useState(false);

  const [productQuery, setProductQuery] = useState("");
  const [productSort, setProductSort] = useState<"sales" | "units" | "title">("sales");

  const [selectedStatusFilter, setSelectedStatusFilter] = useState<"Semua" | OrderStatus>("Semua");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderPage, setOrderPage] = useState(1);
  const [selectedProductModal, setSelectedProductModal] = useState<ProductPerformanceRow | null>(
    null,
  );
  const periodFilterRef = useRef<HTMLDivElement | null>(null);

  // Sync sessionStorage
  useEffect(() => {
    const payload: StoredReportFilter = {
      period,
      customStart,
      customEnd,
    };
    try {
      sessionStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [period, customStart, customEnd]);

  // Click outside & Escape handler for popover
  useEffect(() => {
    if (!periodFilterOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (periodFilterRef.current && !periodFilterRef.current.contains(event.target as Node)) {
        setPeriodFilterOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setPeriodFilterOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [periodFilterOpen]);

  // Resolve active dates & calculate analytics
  const { startDate, endDate } = useMemo(
    () => resolveReportDateRange(period, customStart, customEnd),
    [period, customStart, customEnd],
  );

  const analytics = useMemo(
    () =>
      buildReportAnalytics(
        PROTOTYPE_ORDERS,
        REPORT_CATALOG_PRODUCTS,
        REPORT_CATALOG_CATEGORIES,
        startDate,
        endDate,
      ),
    [startDate, endDate],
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
    setCustomStart("2025-05-10");
    setCustomEnd(REPORT_REFERENCE_DATE);
    setSelectedStatusFilter("Semua");
    setOrderSearch("");
    setOrderPage(1);
    setPeriodFilterOpen(false);
  }

  // Filtered products
  const visibleProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    const filtered = analytics.productPerformance.filter(
      (item) =>
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.isbn.toLowerCase().includes(q),
    );
    return [...filtered].sort((a, b) => {
      if (productSort === "units") {
        return b.unitsSold - a.unitsSold || b.totalSales - a.totalSales || a.title.localeCompare(b.title);
      }
      if (productSort === "title") {
        return a.title.localeCompare(b.title);
      }
      return b.totalSales - a.totalSales || b.unitsSold - a.unitsSold || a.title.localeCompare(b.title);
    });
  }, [analytics.productPerformance, productQuery, productSort]);

  // Filtered orders
  const filteredOrderRecords = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return analytics.filteredRecords.filter((rec) => {
      const matchesStatus =
        selectedStatusFilter === "Semua" || rec.order.status === selectedStatusFilter;
      const matchesQuery =
        !q ||
        rec.order.id.toLowerCase().includes(q) ||
        rec.order.buyer.name.toLowerCase().includes(q) ||
        rec.order.items.some((item) => item.title.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [analytics.filteredRecords, selectedStatusFilter, orderSearch]);

  const orderPageSize = 10;
  const totalOrderPages = Math.max(1, Math.ceil(filteredOrderRecords.length / orderPageSize));
  const safeOrderPage = Math.min(orderPage, totalOrderPages);
  const paginatedOrderRecords = filteredOrderRecords.slice(
    (safeOrderPage - 1) * orderPageSize,
    safeOrderPage * orderPageSize,
  );

  const selectedCatalogProduct = selectedProductModal
    ? REPORT_CATALOG_PRODUCTS.find(
        (p) =>
          p.id === selectedProductModal.productId ||
          p.title.toLowerCase() === selectedProductModal.title.toLowerCase(),
      ) ?? null
    : null;

  const selectedProductOrders = selectedProductModal
    ? analytics.filteredRecords.filter((rec) =>
        selectedProductModal.relatedOrderIds.includes(rec.order.id),
      )
    : [];

  function openProductDetailByTitle(title: string) {
    const found = analytics.productPerformance.find(
      (row) => row.title.toLowerCase() === title.toLowerCase(),
    );
    if (found) setSelectedProductModal(found);
  }

  return (
    <div className="space-y-6">
      {/* Page Heading & Period Filter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Laporan</h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Analisis performa penjualan, kontribusi produk dan kategori, serta distribusi aktivitas
            transaksi UPNVJ Press.
          </p>
        </div>

        {/* Dropdown Period Filter */}
        <div className="relative self-start sm:self-auto" ref={periodFilterRef}>
          <button
            type="button"
            aria-expanded={periodFilterOpen}
            onClick={() => setPeriodFilterOpen((current) => !current)}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <Calendar className="size-4 text-slate-400" />
            <span>{activePeriodLabel}</span>
            <ChevronDown
              className={`size-3.5 text-slate-400 transition-transform ${
                periodFilterOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {periodFilterOpen && (
            <div
              className="absolute right-0 top-11 z-50 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl space-y-2"
              role="dialog"
              aria-label="Pilih periode laporan"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Pilih Periode</h4>
                  <p className="text-[11px] text-slate-400">Seluruh metrik dan grafik akan mengikuti periode ini.</p>
                </div>
                <button
                  type="button"
                  disabled={!hasNonDefaultReportFilter}
                  onClick={handleResetReportFilters}
                  className="text-xs font-medium text-blue-600 hover:underline disabled:opacity-40 disabled:no-underline"
                >
                  Reset
                </button>
              </div>

              <div className="space-y-0.5">
                {REPORT_PERIOD_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handlePeriodSelect(option.value)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-left transition-colors ${
                      period === option.value
                        ? "bg-blue-50 font-semibold text-blue-600"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span>{option.label}</span>
                    {period === option.value && <Check className="size-3.5 text-blue-600" />}
                  </button>
                ))}
              </div>

              {/* Form Periode Kustom */}
              {period === "kustom" && (
                <div className="border-t border-slate-100 pt-2.5 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-[11px] text-slate-600 font-medium">
                      <span>Dari Tanggal</span>
                      <Input
                        type="date"
                        value={customStart}
                        max={customEnd || undefined}
                        onChange={(e) => {
                          setCustomStart(e.target.value);
                          setOrderPage(1);
                        }}
                        className="h-8 text-xs px-2"
                      />
                    </label>
                    <label className="space-y-1 text-[11px] text-slate-600 font-medium">
                      <span>Sampai Tanggal</span>
                      <Input
                        type="date"
                        value={customEnd}
                        min={customStart || undefined}
                        onChange={(e) => {
                          setCustomEnd(e.target.value);
                          setOrderPage(1);
                        }}
                        className="h-8 text-xs px-2"
                      />
                    </label>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!analytics.isValidRange}
                    onClick={() => setPeriodFilterOpen(false)}
                    className="w-full h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium"
                  >
                    Terapkan Periode
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Alert Rentang Tanggal Kustom Tidak Valid */}
      {!analytics.isValidRange && (
        <div className="flex items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          <AlertCircle className="size-4 shrink-0 text-rose-600" />
          <div>
            <strong className="font-semibold">Rentang tanggal kustom tidak valid. </strong>
            <span>Pastikan tanggal mulai tidak melewati tanggal akhir agar data laporan dapat dihitung.</span>
          </div>
        </div>
      )}

      {/* SECTION 1: RINGKASAN PENJUALAN */}
      <section className="space-y-3" aria-labelledby="summary-heading">
        <div>
          <h2 className="text-sm font-semibold text-slate-900" id="summary-heading">
            Ringkasan Penjualan
          </h2>
          <p className="text-xs text-slate-500">
            Metrik utama berdasarkan pesanan yang dibuat pada periode{" "}
            <strong className="text-slate-700 font-semibold">{dateRangeLabel}</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Penjualan</span>
              <div className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                <BarChart2 className="size-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tracking-tight text-slate-900">
                {formatCurrency(analytics.summary.totalSales)}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Dari <strong className="text-slate-600">{analytics.summary.paidOrders}</strong> transaksi dengan pembayaran
                berhasil ({analytics.summary.totalUnitsSold} unit buku)
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Pesanan</span>
              <div className="flex size-7 items-center justify-center rounded-md bg-slate-50 text-slate-600">
                <ShoppingCart className="size-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tracking-tight text-slate-900">
                {analytics.summary.totalOrders}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {analytics.summary.paidOrders} terbayar • {analytics.summary.unpaidOrFailedOrders} menunggu/gagal bayar
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Pesanan Selesai</span>
              <div className="flex size-7 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                <Check className="size-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tracking-tight text-slate-900">
                {analytics.summary.completedOrders}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {analytics.summary.completionRate}% tingkat penyelesaian dari total pesanan
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Rata-rata Nilai Pesanan</span>
              <div className="flex size-7 items-center justify-center rounded-md bg-amber-50 text-amber-600">
                <TrendingUp className="size-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tracking-tight text-slate-900">
                {formatCurrency(analytics.summary.averageOrderValue)}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Rata-rata per transaksi dengan pembayaran berhasil
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: TREN PENJUALAN */}
      <section className="space-y-3" aria-labelledby="trend-heading">
        <div>
          <h2 className="text-sm font-semibold text-slate-900" id="trend-heading">
            Tren Penjualan
          </h2>
          <p className="text-xs text-slate-500">
            Perkembangan nilai penjualan terbayar dan volume pesanan per {analytics.granularityLabel}.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Grafik 1: Nilai Penjualan */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xs font-semibold text-slate-900">Perkembangan Nilai Penjualan</h3>
                <p className="text-[11px] text-slate-400">Akumulasi transaksi dengan pembayaran berhasil.</p>
              </div>
              <span className="text-xs font-bold text-slate-800">
                {formatCurrency(analytics.summary.totalSales)}
              </span>
            </div>
            <SalesValueTrendChart
              buckets={analytics.trend}
              granularityLabel={analytics.granularityLabel}
            />
          </div>

          {/* Grafik 2: Jumlah Pesanan */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xs font-semibold text-slate-900">Jumlah Pesanan Berdasarkan Periode</h3>
                <p className="text-[11px] text-slate-400">Perbandingan seluruh pesanan dan transaksi terbayar.</p>
              </div>
              <span className="text-xs font-bold text-slate-800">
                {analytics.summary.totalOrders} pesanan
              </span>
            </div>
            <OrderVolumeTrendChart
              buckets={analytics.trend}
              granularityLabel={analytics.granularityLabel}
            />
          </div>
        </div>
      </section>

      {/* SECTION 3: PERFORMA PRODUK */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4" aria-labelledby="product-perf-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900" id="product-perf-heading">
              Performa Produk
            </h2>
            <p className="text-xs text-slate-500">
              Daftar produk berdasarkan kuantitas unit terjual dan nilai penjualan dari transaksi pembayaran berhasil.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-700 self-start sm:self-auto">
            {analytics.summary.totalUnitsSold} unit terjual
          </span>
        </div>

        {/* Search & Sort Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              placeholder="Cari nama produk, kategori, atau ISBN..."
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              className="h-9 rounded-md border-slate-200 pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400">Urutkan:</span>
            {[
              { key: "sales", label: "Nilai Penjualan" },
              { key: "units", label: "Unit Terjual" },
              { key: "title", label: "Nama A–Z" },
            ].map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => setProductSort(btn.key as any)}
                className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                  productSort === btn.key
                    ? "bg-blue-50 font-semibold text-blue-600"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4 font-semibold">Produk</th>
                <th className="pb-3 px-4 font-semibold">Kategori</th>
                <th className="pb-3 px-4 font-semibold text-right">Harga Satuan</th>
                <th className="pb-3 px-4 font-semibold text-center">Unit Terjual</th>
                <th className="pb-3 px-4 font-semibold text-right">Total Penjualan</th>
                <th className="pb-3 px-4 font-semibold">Kontribusi</th>
                <th className="pb-3 pl-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {visibleProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Produk tidak ditemukan. Ubah kata kunci pencarian produk untuk melihat daftar performa.
                  </td>
                </tr>
              ) : (
                visibleProducts.map((row) => (
                  <tr key={row.title} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pr-4 max-w-xs">
                      <div className="flex items-center gap-3">
                        <div className="relative size-11 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                          <Image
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
                            className="text-left font-semibold text-slate-800 line-clamp-2 hover:text-blue-600 transition-colors"
                          >
                            {row.title}
                          </button>
                          <p className="text-[11px] text-slate-400">ISBN {row.isbn}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{row.category}</td>

                    <td className="py-3.5 px-4 font-medium text-slate-800 whitespace-nowrap text-right">
                      {formatCurrency(row.unitPrice)}
                    </td>

                    <td className="py-3.5 px-4 text-center font-medium text-slate-800">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {row.unitsSold} unit
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap text-right">
                      {formatCurrency(row.totalSales)}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-slate-700 w-10">
                          {formatPctId(row.contributionPct)}
                        </span>
                        <div className="h-1.5 w-16 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${Math.min(100, Math.max(2, row.contributionPct))}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedProductModal(row)}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
                      >
                        Lihat Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>
            Menampilkan {visibleProducts.length} dari {analytics.productPerformance.length} produk katalog
          </span>
          <span className="font-semibold text-slate-800">
            Akumulasi Penjualan Produk: {formatCurrency(analytics.summary.totalSales)}
          </span>
        </div>
      </section>

      {/* SECTION 4: PERFORMA KATEGORI */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4" aria-labelledby="category-perf-heading">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900" id="category-perf-heading">
              Performa Kategori
            </h2>
            <p className="text-xs text-slate-500">
              Total unit terjual, nilai penjualan, dan kontribusi setiap kategori.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-700">
            {analytics.categoryPerformance.length} kategori
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4 font-semibold">Kategori</th>
                <th className="pb-3 px-4 font-semibold text-center">Unit Terjual</th>
                <th className="pb-3 px-4 font-semibold text-right">Nilai Penjualan</th>
                <th className="pb-3 pl-4 font-semibold">Kontribusi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {analytics.categoryPerformance.map((cat) => (
                <tr key={cat.category} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold text-slate-800">{cat.category}</p>
                    <p className="text-[11px] text-slate-400">{cat.productCount} produk katalog</p>
                  </td>
                  <td className="py-3.5 px-4 text-center font-medium text-slate-800">
                    {cat.unitsSold} unit
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap text-right">
                    {formatCurrency(cat.totalSales)}
                  </td>
                  <td className="py-3.5 pl-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-slate-700 w-10">
                        {formatPctId(cat.contributionPct)}
                      </span>
                      <div className="h-1.5 w-24 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${Math.min(100, Math.max(2, cat.contributionPct))}%` }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>Total {analytics.summary.totalUnitsSold} unit terjual</span>
          <span className="font-semibold text-slate-800">
            Total Kontribusi: {analytics.summary.totalSales > 0 ? "100%" : "0%"} (
            {formatCurrency(analytics.summary.totalSales)})
          </span>
        </div>
      </section>

      {/* SECTION 5: DAFTAR PESANAN PADA PERIODE LAPORAN */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4" aria-labelledby="report-orders-heading">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900" id="report-orders-heading">
              Daftar Pesanan pada Periode Laporan
            </h2>
            <p className="text-xs text-slate-500">
              Telusuri detail pesanan dan produk yang membentuk metrik laporan pada filter aktif.
            </p>
          </div>
          {selectedStatusFilter !== "Semua" && (
            <button
              type="button"
              onClick={() => {
                setSelectedStatusFilter("Semua");
                setOrderPage(1);
              }}
              className="text-xs font-medium text-blue-600 hover:underline self-start sm:self-auto"
            >
              Tampilkan Semua Status
            </button>
          )}
        </div>

        {/* Filter Status Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-slate-400 text-[11px]">Filter Status Pesanan:</span>
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              selectedStatusFilter === "Semua"
                ? "bg-blue-50 text-blue-600 font-semibold border border-blue-200"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60"
            }`}
            onClick={() => {
              setSelectedStatusFilter("Semua");
              setOrderPage(1);
            }}
          >
            <span>Semua Status</span>
            <strong className="font-semibold">{analytics.summary.totalOrders}</strong>
          </button>
          {ALL_ORDER_STATUSES.map((status) => {
            const count =
              analytics.statusDistribution.find((row) => row.status === status)?.count ?? 0;
            const dotColor =
              status === "Selesai"
                ? "bg-emerald-500"
                : status === "Menunggu Pembayaran"
                ? "bg-amber-500"
                : status === "Menunggu Pengiriman"
                ? "bg-blue-500"
                : status === "Sedang Dikirim"
                ? "bg-purple-500"
                : "bg-rose-500";

            return (
              <button
                key={status}
                type="button"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  selectedStatusFilter === status
                    ? "bg-blue-50 text-blue-600 font-semibold border border-blue-200"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60"
                }`}
                onClick={() => {
                  setSelectedStatusFilter(status);
                  setOrderPage(1);
                }}
              >
                <span className={`size-1.5 rounded-full ${dotColor}`} />
                <span>{status}</span>
                <strong className="font-semibold">{count}</strong>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="flex items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              placeholder="Cari nomor pesanan, pembeli, atau judul produk..."
              value={orderSearch}
              onChange={(e) => {
                setOrderSearch(e.target.value);
                setOrderPage(1);
              }}
              className="h-9 rounded-md border-slate-200 pl-9 text-xs"
            />
          </div>
          <span className="text-xs text-slate-400">
            {filteredOrderRecords.length} pesanan sesuai filter
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4 font-semibold">Nomor Pesanan</th>
                <th className="pb-3 px-4 font-semibold">Tanggal Pesanan Dibuat</th>
                <th className="pb-3 px-4 font-semibold">Pembeli</th>
                <th className="pb-3 px-4 font-semibold">Produk</th>
                <th className="pb-3 px-4 font-semibold">Pembayaran</th>
                <th className="pb-3 px-4 font-semibold">Status Pesanan</th>
                <th className="pb-3 px-4 text-right font-semibold">Nilai Transaksi</th>
                <th className="pb-3 pl-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedOrderRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Tidak ada pesanan pada filter ini. Sesuaikan periode, pencarian, atau filter status.
                  </td>
                </tr>
              ) : (
                paginatedOrderRecords.map((rec) => {
                  const timeParts = formatOrderDateParts(rec.basisTimestamp);
                  const firstItem = rec.order.items[0];
                  const isSelesai = rec.order.status === "Selesai";
                  const isMenungguPembayaran = rec.order.status === "Menunggu Pembayaran";
                  const isMenungguPengiriman = rec.order.status === "Menunggu Pengiriman";
                  const isSedangDikirim = rec.order.status === "Sedang Dikirim";
                  const isGagal = rec.order.status === "Gagal";

                  return (
                    <tr key={rec.order.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                        <Link
                          href={`/admin/pesanan/${rec.order.id}?from=laporan`}
                          className="hover:text-blue-600 hover:underline"
                        >
                          {rec.order.id}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-800">{timeParts.date}</div>
                        <div className="text-[11px] text-slate-400">{timeParts.time} WIB</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-medium text-slate-800">{rec.order.buyer.name}</p>
                        <p className="text-[11px] text-slate-400">{rec.order.buyer.email}</p>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <button
                          type="button"
                          className="text-left font-medium text-slate-800 line-clamp-1 hover:text-blue-600 transition-colors"
                          title={`Lihat detail produk ${firstItem.title}`}
                          onClick={() => openProductDetailByTitle(firstItem.title)}
                        >
                          {firstItem.title}
                        </button>
                        {rec.order.items.length > 1 && (
                          <p className="text-[11px] text-slate-400">
                            +{rec.order.items.length - 1} produk lainnya
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {rec.isPaid ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-600 border border-emerald-100/60">
                            Berhasil
                          </span>
                        ) : rec.order.payment.status === "Belum dibayar" ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                            Belum dibayar
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                            Gagal
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isSelesai ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-600 border border-emerald-200/80">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Selesai
                          </span>
                        ) : isMenungguPembayaran ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-300">
                            <span className="size-1.5 rounded-full bg-amber-700" />
                            Menunggu Pembayaran
                          </span>
                        ) : isMenungguPengiriman ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-300">
                            <span className="size-1.5 rounded-full bg-amber-700" />
                            Menunggu Pengiriman
                          </span>
                        ) : isSedangDikirim ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-300">
                            <span className="size-1.5 rounded-full bg-amber-700" />
                            Sedang Dikirim
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-600 border border-rose-200">
                            <span className="size-1.5 rounded-full bg-rose-600" />
                            Gagal
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="font-bold text-slate-900">{formatCurrency(rec.totalAmount)}</div>
                        {!rec.isPaid && (
                          <div className="text-[10px] text-slate-400">Tidak masuk penjualan</div>
                        )}
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/pesanan/${rec.order.id}?from=laporan`}
                          className="text-xs font-medium text-slate-600 hover:text-blue-600 hover:underline"
                        >
                          Lihat Detail
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
          <p>
            Menampilkan <span className="font-semibold text-slate-800">{paginatedOrderRecords.length}</span> dari{" "}
            <span className="font-semibold text-slate-800">{filteredOrderRecords.length}</span> pesanan
          </p>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safeOrderPage <= 1}
              onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
              className="h-8 rounded-md px-2.5 text-xs"
            >
              <ChevronLeft className="size-3.5" />
              Sebelumnya
            </Button>

            <span className="text-xs font-medium text-slate-700">
              Halaman {safeOrderPage} dari {totalOrderPages}
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safeOrderPage >= totalOrderPages}
              onClick={() => setOrderPage((p) => Math.min(totalOrderPages, p + 1))}
              className="h-8 rounded-md px-2.5 text-xs"
            >
              Berikutnya
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </section>

      {/* MODAL: DETAIL PERFORMA & INFORMASI PRODUK */}
      {selectedProductModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          role="presentation"
          onClick={() => setSelectedProductModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Detail Performa &amp; Informasi Produk
                </h3>
                <p className="text-xs text-slate-500">
                  Ringkasan produk berdasarkan pesanan yang dibuat pada periode {dateRangeLabel}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProductModal(null)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none p-1"
                aria-label="Tutup detail produk"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Product Identity */}
              <div className="flex gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-white">
                  <Image
                    src={selectedProductModal.cover}
                    alt={selectedProductModal.title}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {selectedProductModal.catalogStatus}
                  </span>
                  <p className="font-bold text-slate-900 line-clamp-2">{selectedProductModal.title}</p>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-slate-500 pt-1">
                    <div>
                      Kategori: <strong className="text-slate-700">{selectedProductModal.category}</strong>
                    </div>
                    <div>
                      ISBN: <strong className="text-slate-700">{selectedProductModal.isbn}</strong>
                    </div>
                    <div>
                      Harga: <strong className="text-slate-700">{formatCurrency(selectedProductModal.unitPrice)}</strong>
                    </div>
                    <div>
                      Tahun: <strong className="text-slate-700">{selectedCatalogProduct?.publicationYear ?? "-"}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* KPIs Grid */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-[11px] text-slate-400">Unit Terjual (Terbayar)</div>
                  <div className="text-base font-bold text-slate-900">{selectedProductModal.unitsSold} unit</div>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-[11px] text-slate-400">Total Penjualan</div>
                  <div className="text-base font-bold text-slate-900">{formatCurrency(selectedProductModal.totalSales)}</div>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <div className="text-[11px] text-slate-400">Kontribusi Penjualan</div>
                  <div className="text-base font-bold text-blue-600">{formatPctId(selectedProductModal.contributionPct)}</div>
                </div>
              </div>

              {/* Related Orders */}
              <div className="space-y-2">
                <h4 className="font-semibold text-slate-800">
                  Pesanan yang Memuat Produk Ini ({selectedProductOrders.length})
                </h4>
                {selectedProductOrders.length > 0 ? (
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 max-h-48 overflow-y-auto">
                    {selectedProductOrders.map((rec) => {
                      const item = rec.order.items.find(
                        (it) => it.title.toLowerCase() === selectedProductModal.title.toLowerCase(),
                      );
                      const qty = item?.quantity ?? 0;
                      const sub = (item?.unitPrice ?? selectedProductModal.unitPrice) * qty;
                      return (
                        <div key={rec.order.id} className="flex items-center justify-between p-2.5">
                          <div>
                            <strong className="text-slate-900 font-semibold">{rec.order.id}</strong>
                            <p className="text-[11px] text-slate-400">
                              {rec.order.buyer.name} • {formatOrderDate(rec.basisTimestamp)} WIB
                            </p>
                          </div>
                          <div className="text-right flex items-center gap-3">
                            <div>
                              <p className="font-bold text-slate-900">{formatCurrency(sub)}</p>
                              <span className="text-[10px] text-slate-400">{qty} unit</span>
                            </div>
                            <Link
                              href="/admin/pesanan"
                              className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50 transition-colors"
                            >
                              Detail Pesanan
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    Belum ada pesanan untuk produk ini pada periode yang dipilih.
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedProductModal(null)}
                className="rounded-md text-xs"
              >
                Tutup
              </Button>
              {selectedProductModal.productId !== null && (
                <Link
                  href={`/admin/produk/ubah/${selectedProductModal.productId}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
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
