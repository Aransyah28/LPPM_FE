"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  Package,
} from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { BookCover } from "@/components/admin/book-cover";
import { StatusBadge } from "@/components/admin/status-badge";
import { EmptyStateCard } from "@/components/ui/empty-state-card";
import { SectionCard } from "@/components/ui/section-card";
import { useAdminReport, toReportOrder } from "@/hooks/use-admin-report";
import { formatCurrency, formatOrderDate } from "@/lib/report-utils";
import { useAdminStore } from "@/stores/admin-store";

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber?: string; id?: string }>;
}) {
  const resolvedParams = use(params);
  const orderId = decodeURIComponent((resolvedParams.orderNumber ?? resolvedParams.id) || "");
  const searchParams = useSearchParams();
  const fromReports = searchParams.get("from") === "reports";

  const row = useAdminStore((state) =>
    state.orders.find((item) => item.orderNumber === orderId || item.id === orderId)
  );
  useAdminReport();
  const order = row ? toReportOrder(row) : undefined;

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
      <div className="mx-auto max-w-4xl py-4">
        <EmptyStateCard
          icon={AlertCircle}
          title="Detail pesanan tidak ditemukan"
          description={`Pesanan #${orderId} mungkin sudah tidak tersedia atau tautan tidak valid.`}
          ctaLabel={fromReports ? "Kembali ke Laporan" : "Kembali ke Pesanan"}
          ctaHref={fromReports ? "/admin/reports" : "/admin/orders"}
        />
      </div>
    );
  }

  const itemsSubtotal = order.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const shippingFee = order.shippingFee ?? 0;
  const adminFee = order.adminFee ?? 0;
  const discountTotal = order.discountTotal ?? 0;
  const totalAmount =
    order.total ?? itemsSubtotal + shippingFee + adminFee - discountTotal;
  const residualAdjustment =
    totalAmount - (itemsSubtotal + shippingFee + adminFee - discountTotal);
  const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0);

  const showShippingSection =
    order.status === "Menunggu Pengiriman" ||
    order.status === "Sedang Dikirim" ||
    order.status === "Selesai";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Detail Pesanan"
        description="Informasi transaksi bersifat read-only dan diperbarui otomatis oleh layanan terkait."
        backHref={fromReports ? "/admin/reports" : "/admin/orders"}
        backLabel={fromReports ? "Kembali ke Laporan" : "Kembali ke Pesanan"}
        actions={
          fromReports ? (
            <Link
              href="/admin/orders"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-background px-3.5 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-accent"
            >
              Daftar Pesanan
            </Link>
          ) : undefined
        }
      />

      {/* Top Banner */}
      <div className="grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-card p-5 shadow-xs md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="pb-3 md:pb-0 md:pr-6">
          <span className="text-xs font-medium text-muted-foreground">
            Nomor Pesanan
          </span>
          <div className="mt-1 font-mono text-sm font-medium text-foreground">
            {order.orderNumber || order.id}
          </div>
          {order.orderNumber && (
            <div className="mt-0.5 font-mono text-xs font-normal text-muted-foreground">{order.id}</div>
          )}
        </div>
        <div className="py-3 md:px-6 md:py-0">
          <span className="text-xs font-medium text-muted-foreground">
            Tanggal &amp; Waktu Pesanan
          </span>
          <div className="mt-1 text-sm font-medium tabular-nums text-foreground">
            {formatOrderDate(order.orderedAt)} WIB
          </div>
        </div>
        <div className="flex flex-col items-start justify-center pt-3 md:pl-6 md:pt-0">
          <span className="text-xs font-medium text-muted-foreground">
            Status Pesanan
          </span>
          <div className="mt-1.5">
            <StatusBadge status={order.status} domain="order" />
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {showShippingSection && (
          <SectionCard>
            <button
              type="button"
              className="flex w-full items-center justify-between text-left"
              onClick={() => toggleSection("shipping")}
              aria-expanded={expandedSections.shipping}
            >
              <div>
                <h2 className="text-base font-semibold leading-6 text-foreground">
                  Informasi Pengiriman
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Diperbarui otomatis dari API ekspedisi.
                </p>
              </div>
              <div className="flex size-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent hover:text-foreground">
                <ChevronDown
                  className={`size-4 transition-transform duration-200 ${
                    expandedSections.shipping ? "" : "-rotate-90"
                  }`}
                />
              </div>
            </button>

            {expandedSections.shipping && (
              <div className="mt-5 space-y-6 border-t border-border pt-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Ekspedisi</span>
                    <div className="mt-0.5 text-sm font-medium text-foreground">
                      {order.shipping?.courier ?? "Belum ditentukan"}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Nomor Resi</span>
                    <div className="mt-0.5 font-mono text-sm font-medium text-foreground">
                      {order.shipping?.trackingNumber ?? "Belum tersedia"}
                    </div>
                  </div>
                </div>

                {order.shipping?.integrationError && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" />
                    <div>
                      <strong className="font-semibold">Gangguan integrasi ekspedisi</strong>
                      <p className="mt-0.5">{order.shipping.integrationError}</p>
                    </div>
                  </div>
                )}

                {order.shipping?.failureReason && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
                    <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-700 dark:text-rose-400" />
                    <div>
                      <strong className="font-semibold">Penyebab kegagalan pengiriman</strong>
                      <p className="mt-0.5">{order.shipping.failureReason}</p>
                    </div>
                  </div>
                )}

                <div className="pt-2">
                  <h3 className="mb-4 text-xs font-medium text-muted-foreground">
                    Riwayat Tracking
                  </h3>

                  {order.shipping?.history && order.shipping.history.length > 0 ? (
                    <ol className="relative ml-2 space-y-5 border-l border-border">
                      {order.shipping.history.map((event, index) => {
                        const isLatest = index === 0;
                        return (
                          <li key={`${event.time}-${event.label}`} className="ml-4">
                            <span
                              className={`absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-background ${
                                isLatest ? "bg-primary ring-4 ring-muted" : "bg-muted-foreground/50"
                              }`}
                            />
                            <div className="flex flex-col">
                              <span
                                className={`text-sm ${
                                  isLatest
                                    ? "font-medium text-foreground"
                                    : "font-normal text-foreground/85"
                                }`}
                              >
                                {event.label}
                              </span>
                              {event.location && (
                                <span className="mt-0.5 text-xs text-muted-foreground">
                                  {event.location}
                                </span>
                              )}
                              <span className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                                {formatOrderDate(event.time)} WIB
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  ) : (
                    <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                      <Package className="size-4" />
                      <span>Riwayat tracking belum tersedia.</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </SectionCard>
        )}

        {/* Section 2: Rincian Produk */}
        <SectionCard>
          <button
            type="button"
            className="flex w-full items-center justify-between text-left"
            onClick={() => toggleSection("products")}
            aria-expanded={expandedSections.products}
          >
            <div>
              <h2 className="text-base font-semibold leading-6 text-foreground">Rincian Produk</h2>
              <p className="mt-0.5 text-sm tabular-nums text-muted-foreground">
                {totalQuantity} item dalam {order.items.length} produk.
              </p>
            </div>
            <div className="flex size-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent hover:text-foreground">
              <ChevronDown
                className={`size-4 transition-transform duration-200 ${
                  expandedSections.products ? "" : "-rotate-90"
                }`}
              />
            </div>
          </button>

          {expandedSections.products && (
            <div className="mt-5 space-y-4 border-t border-border pt-4">
              <div className="divide-y divide-border">
                {order.items.map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded border border-border bg-muted">
                        <BookCover
                          src={item.image}
                          alt={`Sampul ${item.title}`}
                          fill
                          className="object-cover"
                          sizes="40px"
                        />
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <strong
                          className="line-clamp-1 text-sm font-medium text-foreground"
                          title={item.title}
                        >
                          {item.title}
                        </strong>
                        <span className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                          {formatCurrency(item.unitPrice)} × {item.quantity}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="block text-xs text-muted-foreground">Subtotal</span>
                      <strong className="text-sm font-medium tabular-nums text-foreground">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Subtotal Produk</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {formatCurrency(itemsSubtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Ongkos Kirim</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {formatCurrency(shippingFee)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Biaya Layanan</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {formatCurrency(adminFee)}
                  </span>
                </div>
                {discountTotal > 0 && (
                  <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Diskon</span>
                    <span className="font-medium tabular-nums">
                      -{formatCurrency(discountTotal)}
                    </span>
                  </div>
                )}
                {residualAdjustment !== 0 && (
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Penyesuaian Lainnya</span>
                    <span className="font-medium tabular-nums text-foreground">
                      {residualAdjustment > 0
                        ? formatCurrency(residualAdjustment)
                        : `-${formatCurrency(Math.abs(residualAdjustment))}`}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-border pt-2.5">
                  <span className="text-sm font-medium text-foreground">Total Pembayaran</span>
                  <strong className="text-base font-semibold tabular-nums text-foreground">
                    {formatCurrency(totalAmount)}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </SectionCard>

        {/* Section 3 & 4 side by side on Desktop */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SectionCard>
            <button
              type="button"
              className="flex w-full items-center justify-between text-left"
              onClick={() => toggleSection("payment")}
              aria-expanded={expandedSections.payment}
            >
              <div>
                <h2 className="text-base font-semibold leading-6 text-foreground">
                  Informasi Pembayaran
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Status sesuai catatan pembayaran pesanan.
                </p>
              </div>
              <div className="flex size-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent hover:text-foreground">
                <ChevronDown
                  className={`size-4 transition-transform duration-200 ${
                    expandedSections.payment ? "" : "-rotate-90"
                  }`}
                />
              </div>
            </button>

            {expandedSections.payment && (
              <div className="mt-5 space-y-4 border-t border-border pt-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Metode Pembayaran</span>
                    <div className="mt-0.5 text-sm font-medium text-foreground">
                      {order.payment.method || "—"}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Waktu Pembayaran</span>
                    <div className="mt-0.5 text-sm font-medium tabular-nums text-foreground">
                      {order.payment.paidAt
                        ? `${formatOrderDate(order.payment.paidAt)} WIB`
                        : order.payment.status === "Berhasil"
                          ? `${formatOrderDate(order.orderedAt)} WIB`
                          : "Belum dibayar"}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <span className="text-xs font-medium text-muted-foreground">Status Pembayaran</span>
                    <div className="mt-1.5">
                      <StatusBadge status={order.payment.status} domain="payment" />
                    </div>
                  </div>
                </div>

                {order.payment.failureReason && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
                    <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-700 dark:text-rose-400" />
                    <div>
                      <strong className="font-semibold">Penyebab kegagalan pembayaran</strong>
                      <p className="mt-0.5">{order.payment.failureReason}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </SectionCard>

          <SectionCard>
            <button
              type="button"
              className="flex w-full items-center justify-between text-left"
              onClick={() => toggleSection("buyer")}
              aria-expanded={expandedSections.buyer}
            >
              <div>
                <h2 className="text-base font-semibold leading-6 text-foreground">Informasi Pembeli</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">Data penerima pesanan.</p>
              </div>
              <div className="flex size-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent hover:text-foreground">
                <ChevronDown
                  className={`size-4 transition-transform duration-200 ${
                    expandedSections.buyer ? "" : "-rotate-90"
                  }`}
                />
              </div>
            </button>

            {expandedSections.buyer && (
              <div className="mt-5 space-y-4 border-t border-border pt-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Nama Pembeli</span>
                    <div className="mt-0.5 text-sm font-medium text-foreground">
                      {order.buyer.name}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Nomor Telepon</span>
                    <div className="mt-0.5 text-sm font-medium tabular-nums text-foreground">
                      {order.buyer.phone || "—"}
                    </div>
                  </div>
                </div>
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Email</span>
                  <div className="mt-0.5 text-sm font-medium text-foreground">
                    {order.buyer.email}
                  </div>
                </div>
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Alamat Pengiriman</span>
                  <div className="mt-0.5 text-sm font-medium leading-6 text-foreground">
                    {order.buyer.address || "—"}
                  </div>
                </div>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
