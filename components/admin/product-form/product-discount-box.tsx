"use client";

import { Percent } from "lucide-react";

import { AdminFormField } from "@/components/admin/admin-form-field";
import { AffixInput } from "@/components/admin/affix-input";

interface ProductDiscountBoxProps {
  enabled: boolean;
  originalPrice: string;
  discountPercent: string;
  hasOriginalPriceError: boolean;
  onToggle: (next: boolean) => void;
  onOriginalPriceChange: (val: string) => void;
  onDiscountPercentChange: (val: string) => void;
}

export function ProductDiscountBox({
  enabled,
  originalPrice,
  discountPercent,
  hasOriginalPriceError,
  onToggle,
  onOriginalPriceChange,
  onDiscountPercentChange,
}: ProductDiscountBoxProps) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
            <Percent className="size-4" aria-hidden="true" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-foreground">Diskon Produk</p>
            <p className="text-xs font-normal leading-5 text-muted-foreground">
              Aktifkan harga promo dengan persentase potongan dari harga normal.
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Aktifkan diskon produk"
          onClick={() => onToggle(!enabled)}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            enabled ? "bg-primary" : "bg-input"
          }`}
        >
          <span
            className={`pointer-events-none block size-4 rounded-full bg-background shadow-xs transition-transform ${
              enabled ? "translate-x-4" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>

      {enabled && (
        <div className="mt-4 border-t border-border pt-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AdminFormField
              label="Harga Sebelum Diskon"
              required
              labelClassName="text-xs font-medium text-foreground"
              error={
                hasOriginalPriceError
                  ? "Harus lebih besar dari harga jual setelah diskon."
                  : false
              }
            >
              <AffixInput
                prefix="Rp"
                type="number"
                min={0}
                placeholder="Contoh: 150000"
                value={originalPrice}
                onChange={(e) => onOriginalPriceChange(e.target.value)}
                aria-invalid={hasOriginalPriceError}
              />
            </AdminFormField>

            <AdminFormField
              label="Persentase Diskon (%)"
              labelClassName="text-xs font-medium text-foreground"
            >
              <AffixInput
                suffix="%"
                type="number"
                min={1}
                max={99}
                placeholder="10"
                value={discountPercent}
                onChange={(e) => onDiscountPercentChange(e.target.value)}
              />
            </AdminFormField>
          </div>
        </div>
      )}
    </div>
  );
}
