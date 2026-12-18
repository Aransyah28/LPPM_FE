"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { StatusBadge } from "@/components/admin/status-badge";
import { BookCover } from "@/components/shared/book-cover";
import { Button } from "@/components/ui/button";
import {
  formatCurrency,
  formatOrderDate,
  formatPctId,
  type ProductPerformanceRow,
  type ReportCatalogProduct,
} from "@/lib/admin/report-utils";
import type { ReportOrderRecord } from "@/lib/admin/reports-page";

interface ReportProductModalProps {
  selectedProduct: ProductPerformanceRow | null;
  catalogProduct: ReportCatalogProduct | null;
  relatedOrders: ReportOrderRecord[];
  dateRangeLabel: string;
  onClose: () => void;
}

export function ReportProductModal({
  selectedProduct,
  catalogProduct,
  relatedOrders,
  dateRangeLabel,
  onClose,
}: ReportProductModalProps) {
  if (!selectedProduct) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="presentation"
      onClick={onClose}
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
            onClick={onClose}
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
                src={selectedProduct.cover}
                alt={selectedProduct.title}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <StatusBadge
                status={selectedProduct.catalogStatus}
                domain="product"
                showDot={false}
              />
              <p className="line-clamp-2 text-sm font-medium text-foreground">
                {selectedProduct.title}
              </p>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
                <div>
                  Kategori:{" "}
                  <strong className="font-medium text-foreground">
                    {selectedProduct.category}
                  </strong>
                </div>
                <div>
                  ISBN:{" "}
                  <strong className="font-medium tabular-nums text-foreground">
                    {selectedProduct.isbn}
                  </strong>
                </div>
                <div>
                  Harga:{" "}
                  <strong className="font-medium tabular-nums text-foreground">
                    {formatCurrency(selectedProduct.unitPrice)}
                  </strong>
                </div>
                <div>
                  Tahun:{" "}
                  <strong className="font-medium tabular-nums text-foreground">
                    {catalogProduct?.publicationYear ?? "—"}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-border p-3">
              <div className="text-xs text-muted-foreground">Unit Terjual</div>
              <div className="mt-1 text-base font-bold tabular-nums text-foreground">
                {selectedProduct.unitsSold} unit
              </div>
            </div>
            <div className="rounded-lg border border-border p-3">
              <div className="text-xs text-muted-foreground">Total Penjualan</div>
              <div className="mt-1 text-base font-bold tabular-nums text-foreground">
                {formatCurrency(selectedProduct.totalSales)}
              </div>
            </div>
            <div className="rounded-lg border border-border p-3">
              <div className="text-xs text-muted-foreground">Kontribusi</div>
              <div className="mt-1 text-base font-bold tabular-nums text-foreground">
                {formatPctId(selectedProduct.contributionPct)}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium text-foreground">
              Pesanan yang Memuat Produk Ini ({relatedOrders.length})
            </h4>
            {relatedOrders.length > 0 ? (
              <div className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                {relatedOrders.map((rec) => {
                  const item = rec.order.items.find(
                    (it) =>
                      it.title.toLowerCase() === selectedProduct.title.toLowerCase(),
                  );
                  const qty = item?.quantity ?? 0;
                  const sub = (item?.unitPrice ?? selectedProduct.unitPrice) * qty;
                  return (
                    <div
                      key={rec.order.id}
                      className="flex items-center justify-between p-2.5"
                    >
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
          <Button type="button" variant="outline" onClick={onClose}>
            Tutup
          </Button>
          {selectedProduct.productId !== null && (
            <Link
              href={`/admin/products/${catalogProduct?.slug || selectedProduct.productId}/edit`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
            >
              <ExternalLink className="size-4" />
              Lihat di Kelola Produk
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
