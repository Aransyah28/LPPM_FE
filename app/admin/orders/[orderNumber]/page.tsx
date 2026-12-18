"use client";

import { use } from "react";
import Link from "next/link";
import { AlertCircle, Package } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { CollapsibleSectionCard } from "@/components/admin/collapsible-section-card";
import { InlineStatusCallout } from "@/components/admin/inline-status-callout";
import { StatusBadge } from "@/components/admin/status-badge";
import { BookCover } from "@/components/shared/book-cover";
import { EmptyStateCard } from "@/components/ui/empty-state-card";
import { useAdminOrderDetail } from "@/hooks/admin/use-admin-orders";
import { formatCurrency, formatOrderDate } from "@/lib/admin/report-utils";

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber?: string; id?: string }>;
}) {
  const resolvedParams = use(params);
  const orderId = decodeURIComponent(
    (resolvedParams.orderNumber ?? resolvedParams.id) || "",
  );
  const vm = useAdminOrderDetail(orderId);
  const { order, breakdown, fromReports, expandedSections, toggleSection } = vm;

  if (!order || !breakdown) {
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

      <div className="grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-card p-5 shadow-xs md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="pb-3 md:pb-0 md:pr-6">
          <span className="text-xs font-medium text-muted-foreground">
            Nomor Pesanan
          </span>
          <div className="mt-1 font-mono text-sm font-medium text-foreground">
            {order.orderNumber || order.id}
          </div>
        </div>
        <div className="py-3 md:px-6 md:py-0">
          <span className="text-xs font-medium text-muted-foreground">
            Tanggal &amp; Waktu Pesanan
          </span>
          <div className="mt-1 text-sm font-medium tabular-nums text-foreground">
            {formatOrderDate(order.orderedAt)} WIB
          </div>
        </div>
        <div className="pt-3 md:pl-6 md:pt-0">
          <span className="text-xs font-medium text-muted-foreground">
            Status Pesanan
          </span>
          <div className="mt-1">
            <StatusBadge status={order.status} domain="order" />
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {breakdown.showShippingSection && (
          <CollapsibleSectionCard
            title="Informasi Pengiriman"
            description="Diperbarui otomatis dari API ekspedisi."
            expanded={expandedSections.shipping}
            onToggle={() => toggleSection("shipping")}
            contentClassName="space-y-6"
          >
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  Ekspedisi
                </span>
                <div className="mt-0.5 text-sm font-medium text-foreground">
                  {order.shipping?.courier ?? "Belum ditentukan"}
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  Nomor Resi
                </span>
                <div className="mt-0.5 font-mono text-sm font-medium text-foreground">
                  {order.shipping?.trackingNumber ?? "Belum tersedia"}
                </div>
              </div>
            </div>

            {order.shipping?.integrationError && (
              <InlineStatusCallout
                tone="warning"
                title="Gangguan integrasi ekspedisi"
                message={order.shipping.integrationError}
              />
            )}

            {order.shipping?.failureReason && (
              <InlineStatusCallout
                tone="danger"
                title="Penyebab kegagalan pengiriman"
                message={order.shipping.failureReason}
              />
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
                      <li
                        key={`${event.time}-${event.label}`}
                        className="ml-4"
                      >
                        <span
                          className={`absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-background ${
                            isLatest
                              ? "bg-primary ring-4 ring-muted"
                              : "bg-muted-foreground/50"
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
          </CollapsibleSectionCard>
        )}

        <CollapsibleSectionCard
          title="Rincian Produk"
          description={`${breakdown.totalQuantity} item dalam ${order.items.length} produk.`}
          descriptionClassName="tabular-nums"
          expanded={expandedSections.products}
          onToggle={() => toggleSection("products")}
          contentClassName="space-y-4"
        >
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
                  <span className="block text-xs text-muted-foreground">
                    Subtotal
                  </span>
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
                {formatCurrency(breakdown.itemsSubtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Ongkos Kirim</span>
              <span className="font-medium tabular-nums text-foreground">
                {formatCurrency(breakdown.shippingFee)}
              </span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Biaya Layanan</span>
              <span className="font-medium tabular-nums text-foreground">
                {formatCurrency(breakdown.adminFee)}
              </span>
            </div>
            {breakdown.discountTotal > 0 && (
              <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                <span>Diskon</span>
                <span className="font-medium tabular-nums">
                  -{formatCurrency(breakdown.discountTotal)}
                </span>
              </div>
            )}
            {breakdown.residualAdjustment !== 0 && (
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Penyesuaian Lainnya</span>
                <span className="font-medium tabular-nums text-foreground">
                  {breakdown.residualAdjustment > 0
                    ? formatCurrency(breakdown.residualAdjustment)
                    : `-${formatCurrency(
                        Math.abs(breakdown.residualAdjustment),
                      )}`}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-border pt-2.5">
              <span className="text-sm font-medium text-foreground">
                Total Pembayaran
              </span>
              <strong className="text-base font-semibold tabular-nums text-foreground">
                {formatCurrency(breakdown.totalAmount)}
              </strong>
            </div>
          </div>
        </CollapsibleSectionCard>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <CollapsibleSectionCard
            title="Informasi Pembayaran"
            description="Status sesuai catatan pembayaran pesanan."
            expanded={expandedSections.payment}
            onToggle={() => toggleSection("payment")}
            contentClassName="space-y-4 text-sm"
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  Metode Pembayaran
                </span>
                <div className="mt-0.5 text-sm font-medium text-foreground">
                  {order.payment.method || "—"}
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  Waktu Pembayaran
                </span>
                <div className="mt-0.5 text-sm font-medium tabular-nums text-foreground">
                  {order.payment.paidAt
                    ? `${formatOrderDate(order.payment.paidAt)} WIB`
                    : order.payment.status === "Berhasil"
                      ? `${formatOrderDate(order.orderedAt)} WIB`
                      : "Belum dibayar"}
                </div>
              </div>
              <div className="col-span-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Status Pembayaran
                </span>
                <div className="mt-1.5">
                  <StatusBadge status={order.payment.status} domain="payment" />
                </div>
              </div>
            </div>

            {order.payment.failureReason && (
              <InlineStatusCallout
                tone="danger"
                title="Penyebab kegagalan pembayaran"
                message={order.payment.failureReason}
              />
            )}
          </CollapsibleSectionCard>

          <CollapsibleSectionCard
            title="Informasi Pembeli"
            description="Data penerima pesanan."
            expanded={expandedSections.buyer}
            onToggle={() => toggleSection("buyer")}
            contentClassName="space-y-4 text-sm"
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  Nama Pembeli
                </span>
                <div className="mt-0.5 text-sm font-medium text-foreground">
                  {order.buyer.name}
                </div>
              </div>
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  Nomor Telepon
                </span>
                <div className="mt-0.5 text-sm font-medium tabular-nums text-foreground">
                  {order.buyer.phone || "—"}
                </div>
              </div>
            </div>
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                Email
              </span>
              <div className="mt-0.5 text-sm font-medium text-foreground">
                {order.buyer.email}
              </div>
            </div>
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                Alamat Pengiriman
              </span>
              <div className="mt-0.5 text-sm font-medium leading-6 text-foreground">
                {order.buyer.address || "—"}
              </div>
            </div>
          </CollapsibleSectionCard>
        </div>
      </div>
    </div>
  );
}
