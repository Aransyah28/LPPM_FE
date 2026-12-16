"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  FileText,
  FolderTree,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
  Clock,
} from "lucide-react";

import {
  REPORT_REFERENCE_DATE,
  buildReportAnalytics,
  formatCompactRupiah,
  formatCurrency,
  formatDateRangeLabel,
  type PrototypeOrder,
  type ReportCatalogCategory,
  type ReportCatalogProduct,
} from "@/lib/report-utils";
import {
  REPORT_CATALOG_CATEGORIES,
  REPORT_CATALOG_PRODUCTS,
  PROTOTYPE_ORDERS,
} from "@/lib/report-data";
import { useCatalogStore } from "@/stores/catalog-store";
import { useOrderStore } from "@/stores/order-store";
import { useSubmissionStore } from "@/stores/submission-store";

/* ───────────────────────────────────────────────────────────
   1. TIPE & KONSTANTA KHUSUS DASHBOARD
   ─────────────────────────────────────────────────────────── */
export type DashboardSubmissionStatus =
  | "Diterima"
  | "Perlu Klarifikasi"
  | "Siap Diproses"
  | "Selesai Dipublikasikan";

export type DashboardPeriod = 7 | 30 | 90;

export interface DashboardSubmission {
  id: string;
  title: string;
  date: string; // ISO YYYY-MM-DD
  author: string;
  category: string;
}

// Data ilustrasi pengajuan publikasi khusus dashboard
const DASHBOARD_SUBMISSIONS: DashboardSubmission[] = [
  {
    id: "PUB-2025-0084",
    title: "Transformasi Digital dalam Pengelolaan Perguruan Tinggi",
    date: "2025-05-28",
    author: "Dr. Andika Pratama, S.Kom., M.T.",
    category: "Teknologi & Pendidikan",
  },
  {
    id: "PUB-2025-0081",
    title: "Kebijakan Publik: Teori, Analisis, dan Praktik",
    date: "2025-05-22",
    author: "Prof. Dr. Hendra Wijaya, M.Sc.",
    category: "Ilmu Sosial",
  },
  {
    id: "PUB-2025-0080",
    title: "Metodologi Penelitian Sosial Kontemporer",
    date: "2025-05-20",
    author: "Dr. Rina Kusumawati, S.E., M.M.",
    category: "Metodologi Penelitian",
  },
  {
    id: "PUB-2025-0079",
    title: "Manajemen Risiko pada Organisasi Sektor Publik",
    date: "2025-05-18",
    author: "Drs. Budi Santoso, M.Si.",
    category: "Ekonomi & Bisnis",
  },
  {
    id: "PUB-2025-0078",
    title: "Komunikasi Strategis di Era Media Digital",
    date: "2025-05-15",
    author: "Dr. Maya Indah, S.I.Kom., M.I.Kom.",
    category: "Komunikasi",
  },
  {
    id: "PUB-2025-0077",
    title: "Pengantar Ekonomi Kreatif dan Kewirausahaan Berkelanjutan",
    date: "2025-05-10",
    author: "Prof. Dr. Ahmad Dahlan, S.E., M.B.A.",
    category: "Ekonomi & Bisnis",
  },
  {
    id: "PUB-2025-0083",
    title: "Hukum Siber dan Perlindungan Data Pribadi di Indonesia",
    date: "2025-05-27",
    author: "Dr. Siti Rahmawati, S.H., M.H.",
    category: "Hukum",
  },
  {
    id: "PUB-2025-0082",
    title: "Dasar-Dasar Hukum Bisnis Internasional",
    date: "2025-05-25",
    author: "Farhan Hakim, S.H., LL.M.",
    category: "Hukum",
  },
];

const dashboardSubmissionStatusById: Record<string, DashboardSubmissionStatus> = {
  "PUB-2025-0084": "Siap Diproses",
  "PUB-2025-0083": "Selesai Dipublikasikan",
  "PUB-2025-0082": "Selesai Dipublikasikan",
  "PUB-2025-0081": "Perlu Klarifikasi",
  "PUB-2025-0080": "Diterima",
  "PUB-2025-0079": "Perlu Klarifikasi",
  "PUB-2025-0078": "Diterima",
  "PUB-2025-0077": "Diterima",
};

const dashboardSubmissionPriority: Record<DashboardSubmissionStatus, number> = {
  "Perlu Klarifikasi": 0,
  "Siap Diproses": 1,
  Diterima: 2,
  "Selesai Dipublikasikan": 3,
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
  if (!value) return "-";
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function getOrderTotal(order: PrototypeOrder): number {
  return order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

/* ───────────────────────────────────────────────────────────
   2. KOMPONEN BADGE STATUS SESUAI FIGMA
   ─────────────────────────────────────────────────────────── */
function DashboardStatusBadge({
  status,
  type = "submission",
}: {
  status: string;
  type?: "submission" | "payment" | "product";
}) {
  if (type === "submission") {
    if (status === "Perlu Klarifikasi") {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/80">
          Perlu Klarifikasi
        </span>
      );
    }
    if (status === "Siap Diproses") {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
          Siap Diproses
        </span>
      );
    }
    if (status === "Diterima") {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
          Diterima
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80">
        {status}
      </span>
    );
  }

  if (type === "payment") {
    if (status === "Berhasil") {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-600 border border-emerald-100/60">
          Berhasil
        </span>
      );
    }
    if (status === "Belum dibayar") {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/80">
          Belum dibayar
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-600 border border-rose-200">
        Gagal
      </span>
    );
  }

  // Type === product
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
      {status}
    </span>
  );
}

/* ───────────────────────────────────────────────────────────
   3. GRAFIK TREN PENDAPATAN (SALES)
   ─────────────────────────────────────────────────────────── */
function DashboardRevenueChart({
  buckets,
}: {
  buckets: Array<{
    key: string;
    label: string;
    tooltipRange: string;
    salesValue: number;
  }>;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const width = Math.max(520, buckets.length * 80 + 70);
  const height = 236;
  const left = 64;
  const right = 18;
  const top = 18;
  const bottom = 38;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;

  const maxValue = Math.max(1, ...buckets.map((bucket) => bucket.salesValue));
  const ceiling = Math.ceil(maxValue / 250_000) * 250_000 || 250_000;

  const points = buckets.map((bucket, index) => ({
    ...bucket,
    x:
      buckets.length <= 1
        ? left + plotWidth / 2
        : left + (index / (buckets.length - 1)) * plotWidth,
    y: top + plotHeight - (bucket.salesValue / ceiling) * plotHeight,
  }));

  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(" ");

  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(top + plotHeight).toFixed(
      1
    )} L ${points[0].x.toFixed(1)} ${(top + plotHeight).toFixed(1)} Z`
    : "";

  const selectedPoint = activeIndex !== null ? points[activeIndex] : null;
  const readoutPoint =
    selectedPoint ??
    points.reduce<(typeof points)[number] | null>(
      (best, point) => (!best || point.salesValue >= best.salesValue ? point : best),
      null
    );

  return (
    <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-4 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Tren Pendapatan</h3>
          <p className="text-xs text-slate-500">Nilai transaksi dengan pembayaran terverifikasi</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="size-2 rounded-full bg-blue-600 inline-block" />
          <span>Pendapatan</span>
        </div>
      </div>

      {/* Readout Box */}
      <div className="mb-4 rounded-lg bg-slate-50/80 border border-slate-100 p-3 text-xs flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        {readoutPoint ? (
          <>
            <span className="text-slate-600">
              {selectedPoint ? "Periode dipilih" : "Pendapatan tertinggi"}:{" "}
              <strong className="text-slate-900">{readoutPoint.tooltipRange}</strong>
            </span>
            <strong className="text-sm font-bold text-blue-600">
              {formatCurrency(readoutPoint.salesValue)}
            </strong>
          </>
        ) : (
          <span className="text-slate-500">Belum ada data pendapatan pada rentang ini.</span>
        )}
      </div>

      {/* SVG Chart */}
      <div className="overflow-x-auto">
        <svg
          style={{ width: "100%", minWidth: width }}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Grafik garis tren pendapatan"
          onMouseLeave={() => setActiveIndex(null)}
          className="h-[236px] w-full"
        >
          <defs>
            <linearGradient id="dashboardRevenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.015" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = top + plotHeight - ratio * plotHeight;
            return (
              <g key={ratio}>
                <line
                  x1={left}
                  x2={width - right}
                  y1={y}
                  y2={y}
                  stroke="#f1f5f9"
                  strokeDasharray="3 3"
                />
                <text
                  x={left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px]"
                >
                  {formatCompactRupiah(Math.round(ceiling * ratio)).replace(/^Rp\s+/, "Rp")}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#dashboardRevenueFill)" />}
          {linePath && <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2.5" />}

          {selectedPoint && (
            <line
              x1={selectedPoint.x}
              x2={selectedPoint.x}
              y1={top}
              y2={top + plotHeight}
              stroke="#94a3b8"
              strokeOpacity={0.35}
              strokeDasharray="2 2"
              strokeWidth="1.5"
            />
          )}

          {points.map((point, index) => {
            const isActive = activeIndex === index;
            const hitWidth = Math.max(28, plotWidth / Math.max(1, points.length));
            return (
              <g key={point.key}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isActive ? 5 : 3.5}
                  className={`transition-all ${isActive
                      ? "fill-white stroke-blue-600 stroke-2"
                      : "fill-blue-600 stroke-white stroke-2"
                    }`}
                />
                <text
                  x={point.x}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[10px] transition-colors ${isActive ? "fill-slate-900 font-bold" : "fill-slate-400"
                    }`}
                >
                  {point.label}
                </text>
                <rect
                  x={point.x - hitWidth / 2}
                  y={top}
                  width={hitWidth}
                  height={plotHeight + 24}
                  tabIndex={0}
                  aria-label={`${point.tooltipRange}: ${formatCurrency(point.salesValue)}`}
                  className="cursor-pointer fill-transparent"
                  onMouseEnter={() => setActiveIndex(index)}
                  onPointerDown={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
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
   4. GRAFIK JUMLAH PESANAN (ORDERS)
   ─────────────────────────────────────────────────────────── */
function DashboardOrdersChart({
  buckets,
}: {
  buckets: Array<{
    key: string;
    label: string;
    tooltipRange: string;
    orderCount: number;
  }>;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const width = Math.max(520, buckets.length * 80 + 60);
  const height = 236;
  const left = 44;
  const right = 18;
  const top = 18;
  const bottom = 38;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;

  const maxValue = Math.max(1, ...buckets.map((bucket) => bucket.orderCount));
  const ceiling = Math.max(4, Math.ceil(maxValue / 2) * 2);

  const slotWidth = plotWidth / Math.max(1, buckets.length);
  const barWidth = Math.min(34, Math.max(12, slotWidth * 0.56));

  const selectedBucket = activeIndex !== null ? buckets[activeIndex] : null;
  const readoutBucket =
    selectedBucket ??
    buckets.reduce<(typeof buckets)[number] | null>(
      (best, bucket) => (!best || bucket.orderCount >= best.orderCount ? bucket : best),
      null
    );

  return (
    <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-4 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Jumlah Pesanan</h3>
          <p className="text-xs text-slate-500">Total pesanan masuk pada setiap periode</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="size-2 rounded-full bg-blue-600 inline-block" />
          <span>Pesanan</span>
        </div>
      </div>

      {/* Readout Box */}
      <div className="mb-4 rounded-lg bg-slate-50/80 border border-slate-100 p-3 text-xs flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        {readoutBucket ? (
          <>
            <span className="text-slate-600">
              {selectedBucket ? "Periode dipilih" : "Volume tertinggi"}:{" "}
              <strong className="text-slate-900">{readoutBucket.tooltipRange}</strong>
            </span>
            <strong className="text-sm font-bold text-blue-600">
              {readoutBucket.orderCount} pesanan
            </strong>
          </>
        ) : (
          <span className="text-slate-500">Belum ada pesanan pada rentang ini.</span>
        )}
      </div>

      {/* SVG Chart */}
      <div className="overflow-x-auto">
        <svg
          style={{ width: "100%", minWidth: width }}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Grafik batang jumlah pesanan"
          onMouseLeave={() => setActiveIndex(null)}
          className="h-[236px] w-full"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = top + plotHeight - ratio * plotHeight;
            return (
              <g key={ratio}>
                <line
                  x1={left}
                  x2={width - right}
                  y1={y}
                  y2={y}
                  stroke="#f1f5f9"
                  strokeDasharray="3 3"
                />
                <text
                  x={left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px]"
                >
                  {Math.round(ceiling * ratio)}
                </text>
              </g>
            );
          })}

          {buckets.map((bucket, index) => {
            const valueHeight = (bucket.orderCount / ceiling) * plotHeight;
            const x = left + index * slotWidth + (slotWidth - barWidth) / 2;
            const y = top + plotHeight - valueHeight;
            const isActive = activeIndex === index;

            return (
              <g key={bucket.key}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(0, valueHeight)}
                  rx="4"
                  className={`transition-colors ${isActive ? "fill-blue-700" : "fill-blue-600"}`}
                />
                <text
                  x={x + barWidth / 2}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[10px] transition-colors ${isActive ? "fill-slate-900 font-bold" : "fill-slate-400"
                    }`}
                >
                  {bucket.label}
                </text>
                <rect
                  x={left + index * slotWidth}
                  y={top}
                  width={slotWidth}
                  height={plotHeight + 24}
                  tabIndex={0}
                  aria-label={`${bucket.tooltipRange}: ${bucket.orderCount} pesanan`}
                  className="cursor-pointer fill-transparent"
                  onMouseEnter={() => setActiveIndex(index)}
                  onPointerDown={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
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
   5. BARIS ITEM PERFORMA PRODUK
   ─────────────────────────────────────────────────────────── */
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
    <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 last:border-b-0 hover:bg-slate-50/60 rounded-lg px-2 -mx-2 transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded bg-slate-100 border border-slate-200">
          <Image
            src={product.cover}
            alt={`Sampul ${product.title}`}
            fill
            className="object-cover"
            sizes="40px"
          />
        </div>
        <div className="min-w-0 flex flex-col gap-0.5">
          <strong
            className="text-xs font-semibold text-slate-800 line-clamp-1"
            title={product.title}
          >
            {product.title}
          </strong>
          <span className="text-[11px] text-slate-500">{product.category}</span>
          <div className="flex items-center gap-2 mt-0.5">
            <DashboardStatusBadge status={statusLabel} type="product" />
            <span className="text-[10px] text-slate-400">{helper}</span>
          </div>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <div className="text-xs font-bold text-slate-900">{metricValue}</div>
        <div className="text-[10px] text-slate-400">{metricLabel}</div>
      </div>
    </div>
  );
}

/* ───────────────────────────────────────────────────────────
   6. HALAMAN UTAMA DASHBOARD ADMIN
   ─────────────────────────────────────────────────────────── */
export default function AdminDashboardPage() {
  const storeBooks = useCatalogStore((s) => s.books);
  const storeCategories = useCatalogStore((s) => s.categories);
  const storeOrders = useOrderStore((s) => s.orders);
  const storeSubmissions = useSubmissionStore((s) => s.submissions);

  const fetchAdminBooks = useCatalogStore((s) => s.fetchAdminBooks);
  const fetchCategories = useCatalogStore((s) => s.fetchCategories);
  const fetchAdminOrders = useOrderStore((s) => s.fetchAdminOrders);
  const fetchAdminSubmissions = useSubmissionStore((s) => s.fetchAdminSubmissions);

  useEffect(() => {
    void fetchAdminBooks();
    void fetchCategories();
    void fetchAdminOrders();
    void fetchAdminSubmissions();
  }, [fetchAdminBooks, fetchCategories, fetchAdminOrders, fetchAdminSubmissions]);

  const products: ReportCatalogProduct[] = useMemo(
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

  const categories: ReportCatalogCategory[] = useMemo(
    () =>
      storeCategories.map((c, idx) => ({
        id: Number(c.id) || idx + 1,
        name: c.nama,
        description: c.deskripsi,
      })),
    [storeCategories]
  );

  const orders: PrototypeOrder[] = useMemo(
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

  const submissions: DashboardSubmission[] = useMemo(
    () =>
      storeSubmissions.map((s) => ({
        id: s.id,
        title: s.judulKarya,
        date: s.tanggalPengajuan,
        author: s.penulis || "Penulis LPPM",
        category: s.kategori,
      })),
    [storeSubmissions]
  );

  const [period, setPeriod] = useState<DashboardPeriod>(30);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const startDate = dashboardShiftDate(todayIso, -(period - 1));
  const endDate = todayIso;

  const periodAnalytics = useMemo(
    () => buildReportAnalytics(orders, products, categories, startDate, endDate),
    [orders, products, categories, startDate, endDate]
  );

  const allTimeAnalytics = useMemo(
    () => buildReportAnalytics(orders, products, categories, "2020-01-01", "2099-12-31"),
    [orders, products, categories]
  );

  const publishedProducts = products.filter((p) => p.status === "Published");
  const pendingPayments = orders.filter((o) => o.payment.status === "Belum dibayar");
  const totalVerifiedSales = allTimeAnalytics.summary.totalSales;

  // Sorting dan grouping Pengajuan Publikasi
  const submissionRows = useMemo(() => {
    return submissions
      .map((item) => ({
        ...item,
        status: dashboardSubmissionStatusById[item.id] ?? "Diterima",
      }))
      .sort(
        (a, b) =>
          dashboardSubmissionPriority[a.status] - dashboardSubmissionPriority[b.status] ||
          b.date.localeCompare(a.date)
      );
  }, [submissions]);

  const submissionCounts = useMemo(() => {
    return {
      Diterima: submissionRows.filter((item) => item.status === "Diterima").length,
      "Perlu Klarifikasi": submissionRows.filter((item) => item.status === "Perlu Klarifikasi")
        .length,
      "Siap Diproses": submissionRows.filter((item) => item.status === "Siap Diproses").length,
      "Selesai Dipublikasikan": submissionRows.filter(
        (item) => item.status === "Selesai Dipublikasikan"
      ).length,
    };
  }, [submissionRows]);

  const recentOrders = useMemo(() => {
    return [...orders].sort((a, b) => b.orderedAt.localeCompare(a.orderedAt)).slice(0, 6);
  }, [orders]);

  const bestSellingProducts = useMemo(() => {
    return allTimeAnalytics.productPerformance.filter((item) => item.unitsSold > 0).slice(0, 3);
  }, [allTimeAnalytics]);

  const latestPublishedProducts = useMemo(() => {
    return [...publishedProducts]
      .sort((a, b) => (b.updated || "").localeCompare(a.updated || ""))
      .slice(0, 3);
  }, [publishedProducts]);

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">
          Pantau kondisi operasional UPNVJ Press dan aktivitas yang membutuhkan tindak lanjut.
        </p>
      </div>

      {/* ───────────────────────────────────────────────────────────
         SECTION 1: RINGKASAN OPERASIONAL (5 KPI CARDS)
         ─────────────────────────────────────────────────────────── */}
      <section aria-label="Ringkasan operasional" className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Ringkasan Operasional</h2>
          <p className="text-xs text-slate-500">Gambaran singkat kondisi katalog dan transaksi.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Total Produk */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Total Produk</span>
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <BookOpen className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900">{products.length}</div>
              <p className="text-[11px] text-slate-400 mt-1">Mencakup draft, publikasi, dan arsip</p>
            </div>
          </div>

          {/* Produk Dipublikasikan */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Produk Dipublikasikan</span>
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Package className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900">{publishedProducts.length}</div>
              <p className="text-[11px] text-slate-400 mt-1">
                {products.length
                  ? `${Math.round((publishedProducts.length / products.length) * 100)}% dari total produk`
                  : "0%"}
              </p>
            </div>
          </div>

          {/* Total Pesanan Masuk */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Total Pesanan Masuk</span>
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <ShoppingBag className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900">{orders.length}</div>
              <p className="text-[11px] text-slate-400 mt-1">Seluruh pesanan masuk dari server</p>
            </div>
          </div>

          {/* Total Penjualan */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Total Penjualan</span>
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <TrendingUp className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900">
                {formatCompactRupiah(totalVerifiedSales)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Pembayaran terverifikasi</p>
            </div>
          </div>

          {/* Menunggu Pembayaran */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Menunggu Pembayaran</span>
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Clock className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900">{pendingPayments.length}</div>
              <p className="text-[11px] text-slate-400 mt-1">Belum ada konfirmasi pembayaran</p>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────────────────────────────────────────
         SECTION 2: RINGKASAN PENGAJUAN PUBLIKASI & PENGAJUAN TERBARU
         ─────────────────────────────────────────────────────────── */}
      <section aria-label="Ringkasan pengajuan publikasi" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Ringkasan Pengajuan Publikasi</h2>
            <p className="text-xs text-slate-500">
              Pengajuan karya dari LPPM, diprioritaskan berdasarkan kebutuhan tindak lanjut.
            </p>
          </div>
          <Link
            href="/admin/pengajuan"
            className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            Lihat semua pengajuan <ChevronRight className="size-3.5" />
          </Link>
        </div>

        {/* Status Strip KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <span className="text-xs text-slate-500">Total Pengajuan</span>
            <div className="mt-2 text-xl font-bold text-slate-900">{submissionRows.length}</div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <span className="text-xs text-slate-500">Diterima</span>
            <div className="mt-2 text-xl font-bold text-slate-900">{submissionCounts.Diterima}</div>
          </div>
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/30 p-4 shadow-xs">
            <span className="text-xs text-amber-700 font-medium">Perlu Klarifikasi</span>
            <div className="mt-2 text-xl font-bold text-amber-700">
              {submissionCounts["Perlu Klarifikasi"]}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <span className="text-xs text-slate-500">Siap Diproses</span>
            <div className="mt-2 text-xl font-bold text-slate-900">
              {submissionCounts["Siap Diproses"]}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <span className="text-xs text-slate-500">Selesai Dipublikasikan</span>
            <div className="mt-2 text-xl font-bold text-slate-900">
              {submissionCounts["Selesai Dipublikasikan"]}
            </div>
          </div>
        </div>

        {/* Tabel Pengajuan Terbaru */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Pengajuan Terbaru</h3>
            <p className="text-xs text-slate-500">
              Pengajuan yang memerlukan perhatian admin ditampilkan lebih dahulu.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="pb-3 font-medium">ID Pengajuan</th>
                  <th className="pb-3 font-medium">Judul Karya</th>
                  <th className="pb-3 font-medium">Tanggal Pengajuan</th>
                  <th className="pb-3 font-medium">Status Pengajuan</th>
                  <th className="pb-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissionRows.slice(0, 5).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 font-medium text-slate-900 whitespace-nowrap">
                      <Link
                        href={`/admin/pengajuan/${item.id}`}
                        className="hover:text-blue-600 hover:underline"
                      >
                        {item.id}
                      </Link>
                    </td>
                    <td className="py-3 font-semibold text-slate-800 max-w-sm truncate" title={item.title}>
                      <Link
                        href={`/admin/pengajuan/${item.id}`}
                        className="hover:text-blue-600 transition-colors"
                      >
                        {item.title}
                      </Link>
                    </td>
                    <td className="py-3 text-slate-600 whitespace-nowrap">
                      {formatDashboardDate(item.date)}
                    </td>
                    <td className="py-3 whitespace-nowrap">
                      <DashboardStatusBadge status={item.status} />
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <Link
                        href={`/admin/pengajuan/${item.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                      >
                        Lihat detail <ChevronRight className="size-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ───────────────────────────────────────────────────────────
         SECTION 3: PERFORMA PENJUALAN (CHARTS & PERIOD SWITCH)
         ─────────────────────────────────────────────────────────── */}
      <section aria-label="Performa penjualan" className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Performa Penjualan</h2>
          <p className="text-xs text-slate-500">
            Pendapatan dihitung dari transaksi dengan pembayaran yang telah terverifikasi.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Periode analisis
              </span>
              <div className="text-sm font-bold text-slate-800">
                {formatDateRangeLabel(startDate, endDate)}
              </div>
            </div>

            {/* Switch 7, 30, 90 hari */}
            <div
              className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-medium"
              role="group"
              aria-label="Pilih periode grafik"
            >
              {([7, 30, 90] as DashboardPeriod[]).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPeriod(val)}
                  className={`px-3 py-1.5 rounded-md transition-all ${period === val
                      ? "bg-white text-blue-600 font-semibold shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                    }`}
                  aria-pressed={period === val}
                >
                  {val} hari
                </button>
              ))}
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg bg-slate-50 p-4 border border-slate-100">
              <span className="text-xs text-slate-500">Total Pendapatan Terverifikasi</span>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {formatCurrency(periodAnalytics.summary.totalSales)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-4 border border-slate-100">
              <span className="text-xs text-slate-500">Total Pesanan pada Periode</span>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {periodAnalytics.summary.totalOrders}{" "}
                <small className="text-sm font-normal text-slate-500">pesanan</small>
              </div>
            </div>
          </div>

          {/* Dual Charts: Revenue Line & Orders Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardRevenueChart buckets={periodAnalytics.trend} />
            <DashboardOrdersChart buckets={periodAnalytics.trend} />
          </div>
        </div>
      </section>

      {/* ───────────────────────────────────────────────────────────
         SECTION 4: RINGKASAN PESANAN (PESANAN TERBARU)
         ─────────────────────────────────────────────────────────── */}
      <section aria-label="Ringkasan pesanan" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Ringkasan Pesanan</h2>
            <p className="text-xs text-slate-500">
              Pesanan terbaru dengan status pembayaran dan pemenuhan yang dipisahkan.
            </p>
          </div>
          <Link
            href="/admin/pesanan"
            className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            Kelola pesanan <ChevronRight className="size-3.5" />
          </Link>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Pesanan Terbaru</h3>
            <p className="text-xs text-slate-500">Diurutkan berdasarkan waktu pesanan masuk.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="pb-3 font-medium">ID Pesanan</th>
                  <th className="pb-3 font-medium">Nama Pembeli</th>
                  <th className="pb-3 font-medium">Tanggal Pesanan</th>
                  <th className="pb-3 font-medium">Total Pembayaran</th>
                  <th className="pb-3 font-medium">Status Pembayaran</th>
                  <th className="pb-3 font-medium">Status Pemenuhan</th>
                  <th className="pb-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => {
                  // status pemenuhan
                  const fulfillmentStatus =
                    order.status === "Selesai"
                      ? "Paket diterima pembeli"
                      : order.status === "Sedang Dikirim"
                        ? "Dalam perjalanan ke hub tujuan"
                        : order.status === "Menunggu Pengiriman"
                          ? "Menunggu penjemputan ekspedisi"
                          : "Belum diproses";

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 font-medium text-slate-900 whitespace-nowrap">
                        <Link
                          href={`/admin/pesanan/${order.id}`}
                          className="hover:text-blue-600 hover:underline"
                        >
                          {order.id}
                        </Link>
                      </td>
                      <td className="py-3 font-semibold text-slate-800">{order.buyer.name}</td>
                      <td className="py-3 text-slate-600 whitespace-nowrap">
                        {formatDashboardDate(order.orderedAt.slice(0, 10))}
                      </td>
                      <td className="py-3 font-bold text-slate-900 whitespace-nowrap">
                        {formatCurrency(getOrderTotal(order))}
                      </td>
                      <td className="py-3 whitespace-nowrap">
                        <DashboardStatusBadge status={order.payment.status} type="payment" />
                      </td>
                      <td className="py-3 text-slate-600 whitespace-nowrap">
                        {fulfillmentStatus}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/pesanan/${order.id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                        >
                          Detail <ChevronRight className="size-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ───────────────────────────────────────────────────────────
         SECTION 5: PERFORMA PRODUK (TERLARIS & TERBARU DIPUBLIKASIKAN)
         ─────────────────────────────────────────────────────────── */}
      <section aria-label="Performa produk" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Performa Produk</h2>
            <p className="text-xs text-slate-500">
              Pantau produk terlaris dan produk terbaru yang tersedia di katalog.
            </p>
          </div>
          <Link
            href="/admin/produk"
            className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            Lihat katalog <ChevronRight className="size-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Produk Terlaris */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Produk Terlaris</h3>
              <p className="text-xs text-slate-500">Berdasarkan unit dari transaksi terverifikasi.</p>
            </div>
            <div className="divide-y divide-slate-100">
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
                <p className="text-xs text-slate-400 py-4 text-center">
                  Belum ada data penjualan terverifikasi.
                </p>
              )}
            </div>
          </div>

          {/* Terbaru Dipublikasikan */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Terbaru Dipublikasikan</h3>
              <p className="text-xs text-slate-500">
                Produk dengan status publikasi aktif dan tanggal pembaruan terbaru.
              </p>
            </div>
            <div className="divide-y divide-slate-100">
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
                <p className="text-xs text-slate-400 py-4 text-center">
                  Belum ada produk yang dipublikasikan.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────────────────────────────────────────
         SECTION 6: AKSES CEPAT (QUICK ACTIONS)
         ─────────────────────────────────────────────────────────── */}
      <section aria-label="Akses cepat" className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Akses Cepat</h2>
          <p className="text-xs text-slate-500">Langsung menuju aktivitas administrasi.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <Link
            href="/admin/produk/buat"
            className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-blue-400 hover:shadow-sm transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Plus className="size-4" />
              </div>
              <strong className="text-xs font-semibold text-slate-800">Tambah Produk</strong>
            </div>
            <ChevronRight className="size-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </Link>

          <Link
            href="/admin/produk"
            className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-blue-400 hover:shadow-sm transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <BookOpen className="size-4" />
              </div>
              <strong className="text-xs font-semibold text-slate-800">Kelola Produk</strong>
            </div>
            <ChevronRight className="size-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </Link>

          <Link
            href="/admin/kategori"
            className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-blue-400 hover:shadow-sm transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <FolderTree className="size-4" />
              </div>
              <strong className="text-xs font-semibold text-slate-800">Kelola Kategori</strong>
            </div>
            <ChevronRight className="size-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </Link>

          <Link
            href="/admin/pesanan"
            className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-blue-400 hover:shadow-sm transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <ShoppingBag className="size-4" />
              </div>
              <strong className="text-xs font-semibold text-slate-800">Kelola Pesanan</strong>
            </div>
            <ChevronRight className="size-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </Link>

          <Link
            href="/admin/laporan"
            className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs hover:border-blue-400 hover:shadow-sm transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <TrendingUp className="size-4" />
              </div>
              <strong className="text-xs font-semibold text-slate-800">Laporan Penjualan</strong>
            </div>
            <ChevronRight className="size-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </Link>
        </div>
      </section>
    </div>
  );
}
