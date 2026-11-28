"use client";

import { useMemo, useState, useEffect } from "react";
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
  Package,
  RotateCcw,
  Search,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatRupiah } from "@/lib/format";
import {
  REPORT_MOCK_ORDERS,
  REPORT_PRODUCTS,
  type ReportItemProduct,
  type ReportOrder,
} from "@/lib/report-data";

type PeriodPreset =
  | "hari_ini"
  | "7_hari"
  | "30_hari"
  | "bulan_ini"
  | "bulan_sebelumnya"
  | "tahun_ini"
  | "kustom";

const REPORT_REFERENCE_DATE = new Date("2025-06-08T23:59:59.999Z");

export default function LaporanPage() {
  // Period states with sessionStorage persistence
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("30_hari");
  const [customStartDate, setCustomStartDate] = useState<string>("2025-05-10");
  const [customEndDate, setCustomEndDate] = useState<string>("2025-06-08");
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const [isCustomDateModalOpen, setIsCustomDateModalOpen] = useState(false);
  const [tempStartDate, setTempStartDate] = useState<string>("2025-05-10");
  const [tempEndDate, setTempEndDate] = useState<string>("2025-06-08");

  // Load from sessionStorage
  useEffect(() => {
    try {
      const savedPreset = sessionStorage.getItem("lppm_report_preset");
      const savedStart = sessionStorage.getItem("lppm_report_start");
      const savedEnd = sessionStorage.getItem("lppm_report_end");
      if (savedPreset) setPeriodPreset(savedPreset as PeriodPreset);
      if (savedStart) setCustomStartDate(savedStart);
      if (savedEnd) setCustomEndDate(savedEnd);
    } catch {
      // sessionStorage not available
    }
  }, []);

  // Save to sessionStorage
  const saveSessionFilters = (preset: PeriodPreset, start: string, end: string) => {
    try {
      sessionStorage.setItem("lppm_report_preset", preset);
      sessionStorage.setItem("lppm_report_start", start);
      sessionStorage.setItem("lppm_report_end", end);
    } catch {
      // Ignore
    }
  };

  // Determine active start & end date based on preset
  const { startDate, endDate, isInvalidRange } = useMemo(() => {
    const ref = new Date(REPORT_REFERENCE_DATE);

    if (periodPreset === "kustom") {
      const start = new Date(customStartDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(customEndDate);
      end.setHours(23, 59, 59, 999);
      const invalid = start.getTime() > end.getTime();
      return { startDate: start, endDate: end, isInvalidRange: invalid };
    }

    const end = new Date(ref);
    end.setHours(23, 59, 59, 999);
    const start = new Date(ref);

    if (periodPreset === "hari_ini") {
      start.setHours(0, 0, 0, 0);
    } else if (periodPreset === "7_hari") {
      start.setDate(ref.getDate() - 6);
      start.setHours(0, 0, 0, 0);
    } else if (periodPreset === "30_hari") {
      start.setDate(ref.getDate() - 29);
      start.setHours(0, 0, 0, 0);
    } else if (periodPreset === "bulan_ini") {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
    } else if (periodPreset === "bulan_sebelumnya") {
      start.setMonth(ref.getMonth() - 1, 1);
      start.setHours(0, 0, 0, 0);
      end.setDate(0); // Last day of previous month
      end.setHours(23, 59, 59, 999);
    } else if (periodPreset === "tahun_ini") {
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
    }

    return { startDate: start, endDate: end, isInvalidRange: false };
  }, [periodPreset, customStartDate, customEndDate]);

  // Format label rentang aktif
  const activeDateRangeLabel = useMemo(() => {
    if (isInvalidRange) return "Rentang Tanggal Tidak Valid";
    const startStr = startDate.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const endStr = endDate.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return `${startStr} – ${endStr}`;
  }, [startDate, endDate, isInvalidRange]);

  // Filter orders by active period
  const periodOrders = useMemo(() => {
    if (isInvalidRange) return [];
    return REPORT_MOCK_ORDERS.filter((order) => {
      const orderDate = new Date(order.createdAt).getTime();
      return orderDate >= startDate.getTime() && orderDate <= endDate.getTime();
    });
  }, [startDate, endDate, isInvalidRange]);

  // KPI Calculations
  const kpiData = useMemo(() => {
    if (isInvalidRange || periodOrders.length === 0) {
      return {
        totalPenjualan: 0,
        totalPesanan: 0,
        pesananSelesai: 0,
        rataRataNilaiPesanan: 0,
        totalTerbayar: 0,
        totalMenungguGagal: 0,
        totalUnitTerjual: 0,
        tingkatPenyelesaian: 0,
      };
    }

    const totalPesanan = periodOrders.length;
    const paidOrders = periodOrders.filter((o) => o.paymentStatus === "berhasil");
    const completedOrders = periodOrders.filter((o) => o.status === "selesai");
    const totalTerbayar = paidOrders.length;
    const totalMenungguGagal = totalPesanan - totalTerbayar;

    // Total penjualan dari transaksi pembayaran berhasil
    const totalPenjualan = paidOrders.reduce((sum, o) => {
      const itemsTotal = o.items.reduce((s, i) => s + i.hargaSnapshot * i.qty, 0);
      return sum + itemsTotal;
    }, 0);

    const totalUnitTerjual = paidOrders.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + i.qty, 0),
      0
    );

    const rataRataNilaiPesanan =
      totalTerbayar > 0 ? Math.round(totalPenjualan / totalTerbayar) : 0;
    const tingkatPenyelesaian =
      totalPesanan > 0 ? Math.round((completedOrders.length / totalPesanan) * 100) : 0;

    return {
      totalPenjualan,
      totalPesanan,
      pesananSelesai: completedOrders.length,
      rataRataNilaiPesanan,
      totalTerbayar,
      totalMenungguGagal,
      totalUnitTerjual,
      tingkatPenyelesaian,
    };
  }, [periodOrders, isInvalidRange]);

  // Performa Produk
  const [productSearch, setProductSearch] = useState("");
  const [productSort, setProductSort] = useState<"penjualan" | "unit" | "nama">("penjualan");
  const [selectedProductDetail, setSelectedProductDetail] = useState<ReportItemProduct | null>(
    null
  );

  const productPerformanceList = useMemo(() => {
    const paidOrders = periodOrders.filter((o) => o.paymentStatus === "berhasil");

    const list = REPORT_PRODUCTS.map((prod) => {
      // Cari order yang memuat produk ini
      const relatedOrders = paidOrders.filter((o) =>
        o.items.some((i) => i.bookId === prod.id)
      );

      const unitTerjual = relatedOrders.reduce((sum, o) => {
        const item = o.items.find((i) => i.bookId === prod.id);
        return sum + (item?.qty || 0);
      }, 0);

      const totalPenjualan = unitTerjual * prod.hargaSatuan;

      const kontribusi =
        kpiData.totalPenjualan > 0
          ? ((totalPenjualan / kpiData.totalPenjualan) * 100).toFixed(1)
          : "0.0";

      return {
        ...prod,
        unitTerjual,
        totalPenjualan,
        kontribusi: parseFloat(kontribusi),
      };
    });

    // Filter search
    const filtered = list.filter((p) => {
      if (!productSearch) return true;
      const q = productSearch.toLowerCase();
      return (
        p.judul.toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q) ||
        p.isbn.toLowerCase().includes(q)
      );
    });

    // Sort
    return filtered.sort((a, b) => {
      if (productSort === "penjualan") return b.totalPenjualan - a.totalPenjualan;
      if (productSort === "unit") return b.unitTerjual - a.unitTerjual;
      return a.judul.localeCompare(b.judul);
    });
  }, [periodOrders, kpiData.totalPenjualan, productSearch, productSort]);

  // Performa Kategori
  const categoryPerformanceList = useMemo(() => {
    const catMap = new Map<
      string,
      { unitTerjual: number; nilaiPenjualan: number; katalogCount: number }
    >();

    // Hitung katalog count
    REPORT_PRODUCTS.forEach((p) => {
      const cur = catMap.get(p.kategori) || { unitTerjual: 0, nilaiPenjualan: 0, katalogCount: 0 };
      cur.katalogCount += 1;
      catMap.set(p.kategori, cur);
    });

    // Akumulasi dari produk
    productPerformanceList.forEach((p) => {
      const cur = catMap.get(p.kategori);
      if (cur) {
        cur.unitTerjual += p.unitTerjual;
        cur.nilaiPenjualan += p.totalPenjualan;
      }
    });

    const entries = Array.from(catMap.entries()).map(([kategori, val]) => {
      const kontribusi =
        kpiData.totalPenjualan > 0
          ? ((val.nilaiPenjualan / kpiData.totalPenjualan) * 100).toFixed(1)
          : "0.0";
      return {
        kategori,
        katalogCount: val.katalogCount,
        unitTerjual: val.unitTerjual,
        nilaiPenjualan: val.nilaiPenjualan,
        kontribusi: parseFloat(kontribusi),
      };
    });

    return entries.sort((a, b) => b.nilaiPenjualan - a.nilaiPenjualan);
  }, [productPerformanceList, kpiData.totalPenjualan]);

  // Daftar Pesanan pada Periode Laporan (Tabel bawah)
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [orderCurrentPage, setOrderCurrentPage] = useState(1);
  const ORDER_PAGE_SIZE = 10;

  const filteredOrderList = useMemo(() => {
    return periodOrders
      .filter((o) => {
        // Status filter
        if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) return false;

        // Search query (nomor pesanan, nama pembeli, judul produk)
        if (orderSearchQuery) {
          const q = orderSearchQuery.toLowerCase();
          const matchId = o.id.toLowerCase().includes(q);
          const matchBuyer = o.customerName?.toLowerCase().includes(q);
          const matchProd = o.productName?.toLowerCase().includes(q);
          if (!matchId && !matchBuyer && !matchProd) return false;
        }

        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [periodOrders, orderStatusFilter, orderSearchQuery]);

  const orderTotalPages = Math.max(1, Math.ceil(filteredOrderList.length / ORDER_PAGE_SIZE));
  const paginatedOrderList = filteredOrderList.slice(
    (orderCurrentPage - 1) * ORDER_PAGE_SIZE,
    orderCurrentPage * ORDER_PAGE_SIZE
  );

  // Status mapping
  const STATUS_CONFIG: Record<string, { label: string; dot: string }> = {
    menunggu_pembayaran: { label: "Menunggu Pembayaran", dot: "bg-amber-500" },
    menunggu_pengiriman: { label: "Menunggu Pengiriman", dot: "bg-blue-500" },
    sedang_dikirim: { label: "Sedang Dikirim", dot: "bg-purple-500" },
    selesai: { label: "Selesai", dot: "bg-emerald-500" },
    gagal: { label: "Gagal", dot: "bg-rose-500" },
  };

  const PRESET_LABELS: Record<PeriodPreset, string> = {
    hari_ini: "Hari Ini",
    "7_hari": "7 Hari Terakhir",
    "30_hari": "30 Hari Terakhir",
    bulan_ini: "Bulan Ini",
    bulan_sebelumnya: "Bulan Sebelumnya",
    tahun_ini: "Tahun Ini",
    kustom: "Rentang Tanggal Kustom",
  };

  const handleApplyCustomPeriod = () => {
    setCustomStartDate(tempStartDate);
    setCustomEndDate(tempEndDate);
    setPeriodPreset("kustom");
    saveSessionFilters("kustom", tempStartDate, tempEndDate);
    setIsCustomDateModalOpen(false);
    setIsPeriodDropdownOpen(false);
  };

  const handleSelectPreset = (p: PeriodPreset) => {
    if (p === "kustom") {
      setTempStartDate(customStartDate);
      setTempEndDate(customEndDate);
      setIsCustomDateModalOpen(true);
      return;
    }
    setPeriodPreset(p);
    saveSessionFilters(p, customStartDate, customEndDate);
    setIsPeriodDropdownOpen(false);
  };

  const handleResetPeriod = () => {
    setPeriodPreset("30_hari");
    setCustomStartDate("2025-05-10");
    setCustomEndDate("2025-06-08");
    saveSessionFilters("30_hari", "2025-05-10", "2025-06-08");
    setIsPeriodDropdownOpen(false);
  };

  // Orders inside product detail modal
  const selectedProductOrders = useMemo(() => {
    if (!selectedProductDetail) return [];
    return periodOrders.filter((o) =>
      o.items.some((i) => i.bookId === selectedProductDetail.id)
    );
  }, [selectedProductDetail, periodOrders]);

  return (
    <div className="space-y-6">
      {/* Header & Filter Periode Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Laporan
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Analisis performa penjualan, kontribusi produk dan kategori, serta distribusi aktivitas transaksi UPNVJ Press.
          </p>
        </div>

        {/* Trigger Dropdown Pilihan Periode */}
        <div className="relative self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsPeriodDropdownOpen(!isPeriodDropdownOpen)}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <Calendar className="size-4 text-slate-400" />
            <span>{PRESET_LABELS[periodPreset]}</span>
            <ChevronDown className="size-3.5 text-slate-400" />
          </button>

          {isPeriodDropdownOpen && (
            <div className="absolute right-0 top-11 z-50 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl space-y-1">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                <span className="text-xs font-semibold text-slate-900">Pilih Periode</span>
                <button
                  type="button"
                  onClick={handleResetPeriod}
                  className="text-[11px] font-medium text-blue-600 hover:underline"
                >
                  Reset
                </button>
              </div>
              <p className="px-3 pt-1 text-[11px] text-slate-400">
                Seluruh metrik dan grafik akan mengikuti periode ini.
              </p>

              {(
                [
                  "hari_ini",
                  "7_hari",
                  "30_hari",
                  "bulan_ini",
                  "bulan_sebelumnya",
                  "tahun_ini",
                  "kustom",
                ] as PeriodPreset[]
              ).map((presetKey) => (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => handleSelectPreset(presetKey)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                    periodPreset === presetKey
                      ? "bg-blue-50 font-semibold text-blue-600"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{PRESET_LABELS[presetKey]}</span>
                  {periodPreset === presetKey && <Check className="size-3.5 text-blue-600" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Peringatan Rentang Tanggal Tidak Valid */}
      {isInvalidRange && (
        <div className="flex items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          <AlertCircle className="size-4 shrink-0 text-rose-600" />
          <div>
            <span className="font-semibold">Rentang tanggal tidak valid.</span> Tanggal mulai tidak boleh melewati tanggal akhir. Silakan sesuaikan kembali periode kustom Anda.
          </div>
        </div>
      )}

      {/* SECTION 1: RINGKASAN PENJUALAN */}
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Ringkasan Penjualan</h2>
          <p className="text-xs text-slate-500">
            Metrik utama berdasarkan pesanan yang dibuat pada periode {activeDateRangeLabel}.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Total Penjualan */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Penjualan</span>
              <div className="flex size-7 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                <BarChart2 className="size-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tracking-tight text-slate-900">
                {formatRupiah(kpiData.totalPenjualan)}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Dari {kpiData.totalTerbayar} transaksi dengan pembayaran berhasil ({kpiData.totalUnitTerjual} unit buku)
              </p>
            </div>
          </div>

          {/* Card 2: Total Pesanan */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Pesanan</span>
              <div className="flex size-7 items-center justify-center rounded-md bg-slate-50 text-slate-600">
                <ShoppingCart className="size-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tracking-tight text-slate-900">
                {kpiData.totalPesanan}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {kpiData.totalTerbayar} terbayar • {kpiData.totalMenungguGagal} menunggu/gagal bayar
              </p>
            </div>
          </div>

          {/* Card 3: Pesanan Selesai */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Pesanan Selesai</span>
              <div className="flex size-7 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                <Check className="size-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tracking-tight text-slate-900">
                {kpiData.pesananSelesai}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {kpiData.tingkatPenyelesaian}% tingkat penyelesaian dari total pesanan
              </p>
            </div>
          </div>

          {/* Card 4: Rata-rata Nilai Pesanan */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Rata-rata Nilai Pesanan</span>
              <div className="flex size-7 items-center justify-center rounded-md bg-amber-50 text-amber-600">
                <TrendingUp className="size-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold tracking-tight text-slate-900">
                {formatRupiah(kpiData.rataRataNilaiPesanan)}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Rata-rata per transaksi dengan pembayaran berhasil
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: TREN PENJUALAN */}
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Tren Penjualan</h2>
          <p className="text-xs text-slate-500">
            Perkembangan nilai penjualan terbayar dan volume pesanan per interval 3 hari.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Grafik 1: Perkembangan Nilai Penjualan */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xs font-semibold text-slate-900">Perkembangan Nilai Penjualan</h3>
                <p className="text-[11px] text-slate-400">Akumulasi transaksi dengan pembayaran berhasil</p>
              </div>
              <span className="text-xs font-bold text-slate-800">
                {formatRupiah(kpiData.totalPenjualan)}
              </span>
            </div>

            {isInvalidRange ? (
              <div className="py-16 text-center text-xs text-slate-400">
                Belum Ada Data pada Rentang Ini
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg bg-blue-50/60 p-3 text-xs text-slate-700">
                  <span className="text-[11px] text-slate-500">Puncak per interval 3 hari: 6 Jun 2025 – 8 Jun 2025</span>
                  <div className="mt-0.5 font-bold text-blue-600">
                    Rp 1.266.000 <span className="text-[11px] font-normal text-slate-500">• 5 transaksi terbayar</span>
                  </div>
                </div>

                {/* Simulated SVG Line Chart */}
                <div className="h-44 w-full pt-2">
                  <svg className="size-full overflow-visible" viewBox="0 0 500 120">
                    <defs>
                      <linearGradient id="blueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    {/* Area fill */}
                    <path
                      d="M 20,105 L 70,85 L 125,95 L 180,100 L 235,90 L 290,92 L 345,78 L 400,95 L 470,25 L 470,115 L 20,115 Z"
                      fill="url(#blueGradient)"
                    />
                    {/* Trend Line */}
                    <path
                      d="M 20,105 L 70,85 L 125,95 L 180,100 L 235,90 L 290,92 L 345,78 L 400,95 L 470,25"
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="2"
                    />
                    {/* Data dots */}
                    {[
                      [20, 105],
                      [70, 85],
                      [125, 95],
                      [180, 100],
                      [235, 90],
                      [290, 92],
                      [345, 78],
                      [400, 95],
                      [470, 25],
                    ].map(([cx, cy], idx) => (
                      <circle
                        key={idx}
                        cx={cx}
                        cy={cy}
                        r="3.5"
                        fill="#ffffff"
                        stroke="#2563eb"
                        strokeWidth="2"
                      />
                    ))}
                  </svg>
                  {/* Axis labels */}
                  <div className="flex justify-between pt-1 text-[10px] text-slate-400">
                    <span>10–12 Mei</span>
                    <span>16–18 Mei</span>
                    <span>22–24 Mei</span>
                    <span>28–30 Mei</span>
                    <span>6–8 Jun</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Grafik 2: Jumlah Pesanan Berdasarkan Periode */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xs font-semibold text-slate-900">Jumlah Pesanan Berdasarkan Periode</h3>
                <p className="text-[11px] text-slate-400">Perbandingan seluruh pesanan dan transaksi terbayar</p>
              </div>
              <span className="text-xs font-bold text-slate-800">{kpiData.totalPesanan} pesanan</span>
            </div>

            {isInvalidRange ? (
              <div className="py-16 text-center text-xs text-slate-400">
                Belum Ada Data pada Rentang Ini
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg bg-blue-50/60 p-3 text-xs text-slate-700">
                  <span className="text-[11px] text-slate-500">Volume tertinggi per interval 3 hari: 6 Jun 2025 – 8 Jun 2025</span>
                  <div className="mt-0.5 font-bold text-blue-600">
                    6 pesanan <span className="text-[11px] font-normal text-slate-500">• 5 pembayaran berhasil</span>
                  </div>
                </div>

                {/* Bar Chart Representation */}
                <div className="h-44 w-full pt-4 flex items-end justify-between gap-2 px-2">
                  {[
                    { label: "10-12 Mei", total: 1, paid: 0 },
                    { label: "13-15 Mei", total: 1, paid: 1 },
                    { label: "16-18 Mei", total: 1, paid: 1 },
                    { label: "19-21 Mei", total: 1, paid: 1 },
                    { label: "22-24 Mei", total: 1, paid: 1 },
                    { label: "25-27 Mei", total: 1, paid: 1 },
                    { label: "28-30 Mei", total: 1, paid: 1 },
                    { label: "31 Mei-2 Jun", total: 2, paid: 1 },
                    { label: "3-5 Jun", total: 3, paid: 2 },
                    { label: "6-8 Jun", total: 6, paid: 5 },
                  ].map((bar, idx) => {
                    const maxHeight = 100;
                    const paidHeight = (bar.paid / 6) * maxHeight;
                    const unpaidHeight = ((bar.total - bar.paid) / 6) * maxHeight;

                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-1 group">
                        <div className="w-full max-w-[20px] flex flex-col items-center">
                          {/* Unpaid bar top */}
                          {unpaidHeight > 0 && (
                            <div
                              style={{ height: `${unpaidHeight}px` }}
                              className="w-full bg-slate-200 rounded-t-xs"
                            />
                          )}
                          {/* Paid bar */}
                          <div
                            style={{ height: `${paidHeight}px` }}
                            className={`w-full bg-blue-600 ${unpaidHeight === 0 ? "rounded-t-xs" : ""}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {/* Legend */}
                <div className="flex items-center justify-center gap-4 pt-1 text-[11px] text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-xs bg-blue-600" />
                    <span>Pembayaran berhasil</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-xs bg-slate-200" />
                    <span>Belum / gagal bayar</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 3: PERFORMA PRODUK */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Performa Produk</h2>
            <p className="text-xs text-slate-500">
              Daftar produk berdasarkan kuantitas unit terjual dan nilai penjualan dari transaksi pembayaran berhasil.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-700 self-start sm:self-auto">
            {kpiData.totalUnitTerjual} unit terjual
          </span>
        </div>

        {/* Filter & Sort Controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              placeholder="Cari nama produk, kategori, atau ISBN..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              className="h-9 rounded-md border-slate-200 pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400">Urutkan:</span>
            {(
              [
                ["penjualan", "Nilai Penjualan"],
                ["unit", "Unit Terjual"],
                ["nama", "Nama A–Z"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setProductSort(key)}
                className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                  productSort === key
                    ? "bg-blue-50 font-semibold text-blue-600"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Performance Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4 font-semibold">Produk</th>
                <th className="pb-3 px-4 font-semibold">Kategori</th>
                <th className="pb-3 px-4 font-semibold">Harga Satuan</th>
                <th className="pb-3 px-4 font-semibold text-center">Unit Terjual</th>
                <th className="pb-3 px-4 font-semibold">Total Penjualan</th>
                <th className="pb-3 px-4 font-semibold">Kontribusi</th>
                <th className="pb-3 pl-4 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {productPerformanceList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Produk Tidak Ditemukan. Silakan ubah kata kunci pencarian.
                  </td>
                </tr>
              ) : (
                productPerformanceList.map((prod) => (
                  <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Produk info */}
                    <td className="py-3.5 pr-4 max-w-xs">
                      <div className="flex items-center gap-3">
                        <div className="relative size-11 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                          <Image
                            src={prod.coverUrl}
                            alt={prod.judul}
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 line-clamp-2">{prod.judul}</p>
                          <p className="text-[11px] text-slate-400">ISBN {prod.isbn}</p>
                        </div>
                      </div>
                    </td>

                    {/* Kategori */}
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{prod.kategori}</td>

                    {/* Harga Satuan */}
                    <td className="py-3.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {formatRupiah(prod.hargaSatuan)}
                    </td>

                    {/* Unit Terjual */}
                    <td className="py-3.5 px-4 text-center font-medium text-slate-800">
                      {prod.unitTerjual} unit
                    </td>

                    {/* Total Penjualan */}
                    <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                      {formatRupiah(prod.totalPenjualan)}
                    </td>

                    {/* Kontribusi */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-slate-700 w-10">
                          {prod.kontribusi}%
                        </span>
                        <div className="h-1.5 w-16 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${Math.min(100, prod.kontribusi)}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Aksi */}
                    <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedProductDetail(prod)}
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

        {/* Footer info akumulasi */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>Menampilkan {productPerformanceList.length} dari 6 produk katalog</span>
          <span className="font-semibold text-slate-800">
            Akumulasi Penjualan Produk: {formatRupiah(kpiData.totalPenjualan)}
          </span>
        </div>
      </div>

      {/* SECTION 4: PERFORMA KATEGORI */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Performa Kategori</h2>
            <p className="text-xs text-slate-500">
              Total unit terjual, nilai penjualan, dan kontribusi setiap kategori.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-700">
            {categoryPerformanceList.length} kategori
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4 font-semibold">Kategori</th>
                <th className="pb-3 px-4 font-semibold text-center">Unit Terjual</th>
                <th className="pb-3 px-4 font-semibold">Nilai Penjualan</th>
                <th className="pb-3 pl-4 font-semibold">Kontribusi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {categoryPerformanceList.map((cat, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold text-slate-800">{cat.kategori}</p>
                    <p className="text-[11px] text-slate-400">{cat.katalogCount} produk katalog</p>
                  </td>
                  <td className="py-3.5 px-4 text-center font-medium text-slate-800">
                    {cat.unitTerjual} unit
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                    {formatRupiah(cat.nilaiPenjualan)}
                  </td>
                  <td className="py-3.5 pl-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-slate-700 w-10">
                        {cat.kontribusi}%
                      </span>
                      <div className="h-1.5 w-24 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${Math.min(100, cat.kontribusi)}%` }}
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
          <span>Total {kpiData.totalUnitTerjual} unit terjual</span>
          <span className="font-semibold text-slate-800">
            Total Kontribusi: 100% ({formatRupiah(kpiData.totalPenjualan)})
          </span>
        </div>
      </div>

      {/* SECTION 5: DAFTAR PESANAN PADA PERIODE LAPORAN */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Daftar Pesanan pada Periode Laporan
          </h2>
          <p className="text-xs text-slate-500">
            Telusuri detail pesanan dan produk yang membentuk metrik laporan pada filter aktif.
          </p>
        </div>

        {/* Filter status pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-slate-400 text-[11px]">Filter Status Pesanan:</span>
          {[
            { id: "all", label: `Semua Status (${periodOrders.length})` },
            { id: "menunggu_pembayaran", label: "Menunggu Pembayaran", dot: "bg-amber-500" },
            { id: "menunggu_pengiriman", label: "Menunggu Pengiriman", dot: "bg-blue-500" },
            { id: "sedang_dikirim", label: "Sedang Dikirim", dot: "bg-purple-500" },
            { id: "selesai", label: "Selesai", dot: "bg-emerald-500" },
            { id: "gagal", label: "Gagal", dot: "bg-rose-500" },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => {
                setOrderStatusFilter(pill.id);
                setOrderCurrentPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                orderStatusFilter === pill.id
                  ? "bg-blue-50 text-blue-600 font-semibold border border-blue-200"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60"
              }`}
            >
              {pill.dot && <span className={`size-1.5 rounded-full ${pill.dot}`} />}
              {pill.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              placeholder="Cari nomor pesanan, pembeli, atau judul produk..."
              value={orderSearchQuery}
              onChange={(e) => {
                setOrderSearchQuery(e.target.value);
                setOrderCurrentPage(1);
              }}
              className="h-9 rounded-md border-slate-200 pl-9 text-xs"
            />
          </div>
          <span className="text-xs text-slate-400">
            {filteredOrderList.length} pesanan sesuai filter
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
                <th className="pb-3 pl-4 text-right font-semibold">Nilai Transaksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedOrderList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Tidak Ada Pesanan pada Filter Ini. Sesuaikan periode, pencarian, atau filter status.
                  </td>
                </tr>
              ) : (
                paginatedOrderList.map((order) => {
                  const statusConf = STATUS_CONFIG[order.status] || {
                    label: order.status,
                    dot: "bg-slate-400",
                  };
                  const isPaid = order.paymentStatus === "berhasil";

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Nomor Pesanan */}
                      <td className="py-3.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                        <Link
                          href={`/admin/pesanan`}
                          className="hover:text-blue-600 hover:underline"
                        >
                          {order.id}
                        </Link>
                      </td>

                      {/* Tanggal Pesanan Dibuat */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-800">
                          {new Date(order.createdAt).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(order.createdAt).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          WIB
                        </div>
                      </td>

                      {/* Pembeli */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-medium text-slate-800">{order.customerName}</p>
                        <p className="text-[11px] text-slate-400">{order.customerEmail}</p>
                      </td>

                      {/* Produk */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-medium text-slate-800 line-clamp-1">{order.productName}</p>
                        <p className="text-[11px] text-slate-400">{order.qty} produk dibeli</p>
                      </td>

                      {/* Pembayaran */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isPaid ? (
                          <span className="text-emerald-600 font-medium">Berhasil</span>
                        ) : order.paymentStatus === "belum_dibayar" ? (
                          <span className="text-amber-600 font-medium">Belum dibayar</span>
                        ) : (
                          <span className="text-rose-600 font-medium">Gagal</span>
                        )}
                      </td>

                      {/* Status Pesanan */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={`size-1.5 rounded-full ${statusConf.dot}`} />
                          <span className="text-slate-700">{statusConf.label}</span>
                        </div>
                      </td>

                      {/* Nilai Transaksi */}
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        <div className="font-bold text-slate-900">{formatRupiah(order.total)}</div>
                        {!isPaid && (
                          <div className="text-[10px] text-slate-400">Tidak masuk penjualan</div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination 10 data */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
          <p>
            Menampilkan <span className="font-semibold text-slate-800">{paginatedOrderList.length}</span> dari{" "}
            <span className="font-semibold text-slate-800">{filteredOrderList.length}</span> pesanan
          </p>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={orderCurrentPage <= 1}
              onClick={() => setOrderCurrentPage((p) => Math.max(1, p - 1))}
              className="h-8 rounded-md px-2.5 text-xs"
            >
              <ChevronLeft className="size-3.5" />
              Sebelumnya
            </Button>

            <span className="text-xs font-medium text-slate-700">
              Halaman {orderCurrentPage} dari {orderTotalPages}
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={orderCurrentPage >= orderTotalPages}
              onClick={() => setOrderCurrentPage((p) => Math.min(orderTotalPages, p + 1))}
              className="h-8 rounded-md px-2.5 text-xs"
            >
              Berikutnya
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* MODAL: Pilihan Rentang Tanggal Kustom */}
      <Dialog open={isCustomDateModalOpen} onOpenChange={setIsCustomDateModalOpen}>
        <DialogContent className="sm:max-w-md rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Rentang Tanggal Kustom
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Tentukan tanggal mulai dan akhir untuk periode laporan yang diinginkan.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Dari Tanggal</label>
              <Input
                type="date"
                value={tempStartDate}
                onChange={(e) => setTempStartDate(e.target.value)}
                className="h-9 rounded-md border-slate-200 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700">Sampai Tanggal</label>
              <Input
                type="date"
                value={tempEndDate}
                onChange={(e) => setTempEndDate(e.target.value)}
                className="h-9 rounded-md border-slate-200 text-xs"
              />
            </div>

            {new Date(tempStartDate).getTime() > new Date(tempEndDate).getTime() && (
              <p className="text-[11px] text-rose-600 font-medium">
                Peringatan: Tanggal mulai tidak boleh melewati tanggal akhir.
              </p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCustomDateModalOpen(false)}
              className="rounded-md text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleApplyCustomPeriod}
              className="rounded-md bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Terapkan Periode
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL: Detail Performa Produk (RPT-19 & RPT-20) */}
      <Dialog
        open={Boolean(selectedProductDetail)}
        onOpenChange={(open) => !open && setSelectedProductDetail(null)}
      >
        <DialogContent className="sm:max-w-lg rounded-xl max-h-[85vh] overflow-y-auto">
          {selectedProductDetail && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base font-bold text-slate-900">
                  Detail Performa Produk
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  Rincian penjualan dan pesanan terkait dalam periode aktif.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2 text-xs">
                {/* Product Metadata Info */}
                <div className="flex gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-white">
                    <Image
                      src={selectedProductDetail.coverUrl}
                      alt={selectedProductDetail.judul}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h4 className="font-bold text-slate-900 line-clamp-2">
                      {selectedProductDetail.judul}
                    </h4>
                    <p className="text-slate-500 text-[11px]">
                      Kategori: <span className="text-slate-700 font-medium">{selectedProductDetail.kategori}</span> • ISBN: {selectedProductDetail.isbn}
                    </p>
                    <p className="text-slate-500 text-[11px]">
                      Harga Katalog: <span className="font-semibold text-slate-800">{formatRupiah(selectedProductDetail.hargaSatuan)}</span>
                    </p>
                  </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-slate-200 p-2.5">
                    <div className="text-[11px] text-slate-400">Unit Terjual</div>
                    <div className="text-base font-bold text-slate-900">
                      {selectedProductOrders
                        .filter((o) => o.paymentStatus === "berhasil")
                        .reduce(
                          (sum, o) =>
                            sum + (o.items.find((i) => i.bookId === selectedProductDetail.id)?.qty || 0),
                          0
                        )}{" "}
                      unit
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-2.5">
                    <div className="text-[11px] text-slate-400">Total Penjualan</div>
                    <div className="text-base font-bold text-slate-900">
                      {formatRupiah(
                        selectedProductOrders
                          .filter((o) => o.paymentStatus === "berhasil")
                          .reduce(
                            (sum, o) =>
                              sum +
                              (o.items.find((i) => i.bookId === selectedProductDetail.id)?.qty || 0) *
                                selectedProductDetail.hargaSatuan,
                            0
                          )
                      )}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-2.5">
                    <div className="text-[11px] text-slate-400">Kontribusi</div>
                    <div className="text-base font-bold text-blue-600">
                      {kpiData.totalPenjualan > 0
                        ? (
                            (selectedProductOrders
                              .filter((o) => o.paymentStatus === "berhasil")
                              .reduce(
                                (sum, o) =>
                                  sum +
                                  (o.items.find((i) => i.bookId === selectedProductDetail.id)?.qty || 0) *
                                    selectedProductDetail.hargaSatuan,
                                0
                              ) /
                              kpiData.totalPenjualan) *
                            100
                          ).toFixed(1)
                        : "0.0"}
                      %
                    </div>
                  </div>
                </div>

                {/* Orders with this product */}
                <div className="space-y-2">
                  <h5 className="font-semibold text-slate-800">
                    Daftar Pesanan Terkait ({selectedProductOrders.length})
                  </h5>
                  {selectedProductOrders.length === 0 ? (
                    <p className="py-4 text-center text-slate-400 text-xs">
                      Belum ada pesanan untuk produk ini pada periode yang dipilih.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 max-h-48 overflow-y-auto">
                      {selectedProductOrders.map((ord) => (
                        <div key={ord.id} className="flex items-center justify-between p-2.5">
                          <div>
                            <p className="font-semibold text-slate-800">{ord.id}</p>
                            <p className="text-[11px] text-slate-400">{ord.customerName}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-slate-900">{formatRupiah(ord.total)}</p>
                            <span
                              className={`text-[10px] font-medium ${
                                ord.paymentStatus === "berhasil"
                                  ? "text-emerald-600"
                                  : "text-amber-600"
                              }`}
                            >
                              {ord.paymentStatus === "berhasil" ? "Terbayar" : "Belum bayar"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="flex items-center justify-between sm:justify-between pt-2">
                {selectedProductDetail.terhubungKatalog ? (
                  <Link
                    href={`/admin/produk/ubah/book-1`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline"
                  >
                    <ExternalLink className="size-3.5" />
                    Kelola Produk di Katalog
                  </Link>
                ) : (
                  <span />
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedProductDetail(null)}
                  className="rounded-md text-xs"
                >
                  Tutup
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
