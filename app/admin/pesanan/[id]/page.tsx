"use client";

import { use, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Package,
} from "lucide-react";

import { formatCurrency, formatOrderDate, type PrototypeOrder } from "@/lib/report-utils";
import { PROTOTYPE_ORDERS } from "@/lib/report-data";
import { useOrderStore } from "@/stores/order-store";

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const orderId = resolvedParams.id;
  const searchParams = useSearchParams();
  const fromReports = searchParams.get("from") === "laporan";

  // Cek pada PROTOTYPE_ORDERS (sumber data komprehensif prototype) atau orderStore lokal
  const storeOrders = useOrderStore((state) => state.orders);

  const order: PrototypeOrder | undefined =
    PROTOTYPE_ORDERS.find((item) => item.id.toLowerCase() === orderId.toLowerCase()) ||
    (() => {
      const match = storeOrders.find(
        (item) => item.id.toLowerCase() === orderId.toLowerCase()
      );
      if (!match) return undefined;
      // Adaptasi fallback dari order-store
      return {
        id: match.id,
        orderedAt: match.createdAt,
        buyer: {
          name: match.customerName || match.address?.namaPenerima || "Pembeli",
          email: match.customerEmail || "pembeli@example.com",
          phone: match.address?.telepon,
          address: match.address
            ? `${match.address.alamatLengkap}, ${match.address.kota}, ${match.address.provinsi} ${match.address.kodePos}`
            : undefined,
        },
        items: match.items.map((i) => ({
          bookId: i.bookId,
          title: `Buku #${i.bookId}`,
          unitPrice: i.hargaSnapshot,
          quantity: i.qty,
          image: "/books/book-1.webp",
        })),
        payment: {
          status:
            match.status === "selesai" ||
            match.status === "sedang_dikirim" ||
            match.status === "menunggu_pengiriman"
              ? "Berhasil"
              : match.status === "gagal"
              ? "Gagal"
              : "Belum dibayar",
          method: match.paymentMethod,
        },
        shipping: {
          status:
            match.status === "selesai"
              ? "Paket diterima pembeli"
              : match.status === "sedang_dikirim"
              ? "Dalam perjalanan"
              : "Menunggu penjemputan",
          history: [],
        },
        status:
          match.status === "selesai"
            ? "Selesai"
            : match.status === "sedang_dikirim"
            ? "Sedang Dikirim"
            : match.status === "menunggu_pengiriman"
            ? "Menunggu Pengiriman"
            : match.status === "gagal"
            ? "Gagal"
            : "Menunggu Pembayaran",
      } as PrototypeOrder;
    })();

  const [expandedSections, setExpandedSections] = useState({
    shipping: true,
    products: true,
    payment: true,
    buyer: true,
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  if (!order) {
    return (
      <div className="p-6 sm:p-8 max-w-4xl mx-auto">
        <div
          className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center"
          role="alert"
        >
          <div className="flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-500 mb-3">
            <AlertCircle className="size-6" />
          </div>
          <strong className="text-base font-semibold text-slate-800">
            Detail pesanan tidak ditemukan
          </strong>
          <span className="text-xs text-slate-500 mt-1 max-w-sm">
            Pesanan #{orderId} mungkin sudah tidak tersedia atau tautan tidak valid.
          </span>
          <Link
            href={fromReports ? "/admin/laporan" : "/admin/pesanan"}
            className="mt-5 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            {fromReports ? "Kembali ke Laporan" : "Kembali ke Pesanan"}
          </Link>
        </div>
      </div>
    );
  }

  const totalAmount = order.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0);

  const showShippingSection =
    order.status === "Menunggu Pengiriman" ||
    order.status === "Sedang Dikirim" ||
    order.status === "Selesai";

  const isSelesai = order.status === "Selesai";
  const isMenungguPembayaran = order.status === "Menunggu Pembayaran";
  const isMenungguPengiriman = order.status === "Menunggu Pengiriman";
  const isSedangDikirim = order.status === "Sedang Dikirim";

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Heading & Action Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Detail Pesanan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Informasi transaksi bersifat read-only dan diperbarui otomatis oleh layanan terkait.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {fromReports ? (
            <>
              <Link
                href="/admin/laporan"
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
              >
                <ArrowLeft className="size-3.5" />
                Kembali ke Laporan
              </Link>
              <Link
                href="/admin/pesanan"
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
              >
                Daftar Pesanan
              </Link>
            </>
          ) : (
            <Link
              href="/admin/pesanan"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              Kembali ke Pesanan
            </Link>
          )}
        </div>
      </div>

      {/* Top Banner: Ringkasan Identitas Pesanan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="pb-3 sm:pb-0 sm:pr-6">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Nomor Pesanan
          </span>
          <div className="text-base font-bold text-slate-900 mt-0.5">{order.id}</div>
        </div>
        <div className="py-3 sm:py-0 sm:px-6">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Tanggal dan Waktu Pesanan
          </span>
          <div className="text-sm font-semibold text-slate-800 mt-0.5">
            {formatOrderDate(order.orderedAt)} WIB
          </div>
        </div>
        <div className="pt-3 sm:pt-0 sm:pl-6 flex flex-col justify-center items-start">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Status Pesanan
          </span>
          <div className="mt-1">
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
          </div>
        </div>
      </div>

      {/* Main & Side Layout Sesuai Desain */}
      <div className="space-y-6">
        {/* Section 1: Informasi Pengiriman (Jika Sudah Dikirim/Selesai) */}
        {showShippingSection && (
          <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all">
            <button
              type="button"
              className="flex w-full items-center justify-between text-left"
              onClick={() => toggleSection("shipping")}
              aria-expanded={expandedSections.shipping}
            >
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Informasi Pengiriman
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Diperbarui otomatis dari API ekspedisi.
                </p>
              </div>
              <div className="flex size-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50">
                <ChevronDown
                  className={`size-4 transition-transform duration-200 ${
                    expandedSections.shipping ? "" : "-rotate-90"
                  }`}
                />
              </div>
            </button>

            {expandedSections.shipping && (
              <div className="mt-5 pt-4 border-t border-slate-100 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400">Ekspedisi</span>
                    <div className="font-semibold text-slate-800 mt-0.5">
                      {order.shipping?.courier ?? "Belum ditentukan"}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Nomor Resi</span>
                    <div className="font-mono font-semibold text-slate-800 mt-0.5">
                      {order.shipping?.trackingNumber ?? "Belum tersedia"}
                    </div>
                  </div>
                </div>

                {order.shipping?.integrationError && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-800">
                    <AlertTriangle className="size-4 shrink-0 mt-0.5 text-amber-600" />
                    <div>
                      <strong className="font-semibold">Gangguan integrasi ekspedisi</strong>
                      <p className="mt-0.5">{order.shipping.integrationError}</p>
                    </div>
                  </div>
                )}

                {order.shipping?.failureReason && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50/60 p-3 text-xs text-rose-800">
                    <AlertCircle className="size-4 shrink-0 mt-0.5 text-rose-600" />
                    <div>
                      <strong className="font-semibold">Penyebab kegagalan pengiriman</strong>
                      <p className="mt-0.5">{order.shipping.failureReason}</p>
                    </div>
                  </div>
                )}

                {/* Riwayat Tracking Vertical Timeline */}
                <div className="pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
                    Riwayat Tracking
                  </h3>

                  {order.shipping?.history && order.shipping.history.length > 0 ? (
                    <ol className="relative ml-2 border-l border-blue-200 space-y-5">
                      {order.shipping.history.map((event, index) => {
                        const isLatest = index === 0;
                        return (
                          <li key={`${event.time}-${event.label}`} className="ml-4">
                            <span
                              className={`absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-white ${
                                isLatest ? "bg-blue-600 ring-4 ring-blue-100" : "bg-slate-300"
                              }`}
                            />
                            <div className="flex flex-col">
                              <span
                                className={`text-xs ${
                                  isLatest
                                    ? "font-bold text-slate-900"
                                    : "font-medium text-slate-700"
                                }`}
                              >
                                {event.label}
                              </span>
                              {event.location && (
                                <span className="text-[11px] text-slate-500 mt-0.5">
                                  {event.location}
                                </span>
                              )}
                              <span className="text-[10px] text-slate-400 mt-0.5">
                                {formatOrderDate(event.time)} WIB
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
                      <Package className="size-4" />
                      <span>Riwayat tracking belum tersedia.</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Section 2: Rincian Produk */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all">
          <button
            type="button"
            className="flex w-full items-center justify-between text-left"
            onClick={() => toggleSection("products")}
            aria-expanded={expandedSections.products}
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900">Rincian Produk</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {totalQuantity} item dalam {order.items.length} produk.
              </p>
            </div>
            <div className="flex size-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50">
              <ChevronDown
                className={`size-4 transition-transform duration-200 ${
                  expandedSections.products ? "" : "-rotate-90"
                }`}
              />
            </div>
          </button>

          {expandedSections.products && (
            <div className="mt-5 pt-4 border-t border-slate-100 space-y-4">
              <div className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded bg-slate-100 border border-slate-200">
                        <Image
                          src={item.image}
                          alt={`Sampul ${item.title}`}
                          fill
                          className="object-cover"
                          sizes="40px"
                        />
                      </div>
                      <div className="min-w-0 flex flex-col">
                        <strong
                          className="text-xs font-semibold text-slate-800 line-clamp-1"
                          title={item.title}
                        >
                          {item.title}
                        </strong>
                        <span className="text-[11px] text-slate-400 mt-0.5">
                          {formatCurrency(item.unitPrice)} × {item.quantity}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="text-[10px] text-slate-400 block">Subtotal</span>
                      <strong className="text-xs font-bold text-slate-900">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total Row */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-xs font-medium text-slate-600">Total Pembayaran</span>
                <strong className="text-base font-bold text-slate-900">
                  {formatCurrency(totalAmount)}
                </strong>
              </div>
            </div>
          )}
        </section>

        {/* Section 3: Informasi Pembayaran */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all">
          <button
            type="button"
            className="flex w-full items-center justify-between text-left"
            onClick={() => toggleSection("payment")}
            aria-expanded={expandedSections.payment}
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900">Informasi Pembayaran</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Status diverifikasi otomatis melalui Midtrans.
              </p>
            </div>
            <div className="flex size-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50">
              <ChevronDown
                className={`size-4 transition-transform duration-200 ${
                  expandedSections.payment ? "" : "-rotate-90"
                }`}
              />
            </div>
          </button>

          {expandedSections.payment && (
            <div className="mt-5 pt-4 border-t border-slate-100 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400">Metode Pembayaran</span>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {order.payment.method || "QRIS / Transfer Bank"}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Waktu Pembayaran</span>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {order.payment.paidAt
                      ? `${formatOrderDate(order.payment.paidAt)} WIB`
                      : order.payment.status === "Berhasil"
                      ? `${formatOrderDate(order.orderedAt)} WIB`
                      : "Belum dibayar"}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Status Pembayaran</span>
                  <div className="mt-1">
                    {order.payment.status === "Berhasil" ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-600 border border-emerald-100/60">
                        Berhasil
                      </span>
                    ) : order.payment.status === "Belum dibayar" ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                        Belum dibayar
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                        Gagal
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {order.payment.failureReason && (
                <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50/60 p-3 text-xs text-rose-800">
                  <AlertCircle className="size-4 shrink-0 mt-0.5 text-rose-600" />
                  <div>
                    <strong className="font-semibold">Penyebab kegagalan pembayaran</strong>
                    <p className="mt-0.5">{order.payment.failureReason}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Section 4: Informasi Pembeli */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all">
          <button
            type="button"
            className="flex w-full items-center justify-between text-left"
            onClick={() => toggleSection("buyer")}
            aria-expanded={expandedSections.buyer}
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900">Informasi Pembeli</h2>
              <p className="text-xs text-slate-500 mt-0.5">Data penerima pesanan.</p>
            </div>
            <div className="flex size-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50">
              <ChevronDown
                className={`size-4 transition-transform duration-200 ${
                  expandedSections.buyer ? "" : "-rotate-90"
                }`}
              />
            </div>
          </button>

          {expandedSections.buyer && (
            <div className="mt-5 pt-4 border-t border-slate-100 space-y-4 text-xs">
              <div>
                <span className="text-slate-400">Nama Pembeli</span>
                <div className="font-semibold text-slate-800 mt-0.5">{order.buyer.name}</div>
              </div>
              <div>
                <span className="text-slate-400">Email</span>
                <div className="font-semibold text-slate-800 mt-0.5">{order.buyer.email}</div>
              </div>
              <div>
                <span className="text-slate-400">Nomor Telepon</span>
                <div className="font-semibold text-slate-800 mt-0.5">
                  {order.buyer.phone || "0812-3456-7890"}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Alamat Pengiriman</span>
                <div className="font-medium text-slate-800 mt-0.5 max-w-lg">
                  {order.buyer.address ||
                    "Jl. RS Fatmawati No. 24, Cilandak, Jakarta Selatan 12430"}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
