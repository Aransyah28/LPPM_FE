"use client";

import { useRef } from "react";
import { ChevronDown, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, InputWithIcon } from "@/components/ui/input";
import { useProductFilterDialog } from "@/hooks/admin/use-product-filter-dialog";
import { formatRupiah } from "@/lib/format";
import type { Category } from "@/lib/types";

interface ProductFilterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  maxPriceCeiling: number;
  appliedCategories: string[];
  appliedMinPrice: number | null;
  appliedMaxPrice: number | null;
  description?: string;
  onApply: (filters: {
    categories: string[];
    minPrice: number | null;
    maxPrice: number | null;
  }) => void;
  onReset: () => void;
}

export function ProductFilterDialog({
  open,
  onOpenChange,
  categories,
  maxPriceCeiling,
  appliedCategories,
  appliedMinPrice,
  appliedMaxPrice,
  description = "Pilih satu atau beberapa filter untuk mempersempit daftar produk.",
  onApply,
  onReset,
}: ProductFilterDialogProps) {
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const filterDialog = useProductFilterDialog({
    dropdownRef,
    categories,
    maxPriceCeiling,
    appliedCategories,
    appliedMinPrice,
    appliedMaxPrice,
    onOpenChange,
    onApply,
    onReset,
  });

  return (
    <Dialog open={open} onOpenChange={filterDialog.handleOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Filter Produk</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          <div className="space-y-1.5" ref={dropdownRef}>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">Kategori</label>
              {filterDialog.selectedCategories.length > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={filterDialog.clearSelectedCategories}
                >
                  Bersihkan pilihan
                </Button>
              ) : (
                <span className="text-xs font-normal text-muted-foreground">
                  Opsional
                </span>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  filterDialog.setIsCategoryDropdownOpen((prev) => !prev)
                }
                aria-expanded={filterDialog.isCategoryDropdownOpen}
                className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 text-sm font-normal text-foreground shadow-xs transition-colors hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
              >
                <span className="truncate">
                  {filterDialog.selectedCategories.length === 0
                    ? "Semua kategori"
                    : `${filterDialog.selectedCategories.length} kategori dipilih`}
                </span>
                <ChevronDown
                  className={`size-4 text-muted-foreground transition-transform ${
                    filterDialog.isCategoryDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {filterDialog.isCategoryDropdownOpen && (
                <div className="absolute left-0 top-full z-30 mt-1.5 w-full space-y-2 rounded-md border border-border bg-popover p-2 text-popover-foreground shadow-md">
                  <InputWithIcon
                    icon={Search}
                    type="text"
                    placeholder="Cari kategori..."
                    value={filterDialog.categorySearchQuery}
                    onChange={(e) =>
                      filterDialog.setCategorySearchQuery(e.target.value)
                    }
                    className="h-8 text-sm"
                    autoFocus
                  />

                  <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                    {filterDialog.matchingCategories.length === 0 ? (
                      <p className="py-3 text-center text-xs text-muted-foreground">
                        Kategori tidak ditemukan.
                      </p>
                    ) : (
                      filterDialog.matchingCategories.map((cat) => {
                        const isChecked =
                          filterDialog.selectedCategories.includes(cat.nama);
                        return (
                          <label
                            key={cat.id}
                            className={`flex cursor-pointer select-none items-center gap-2.5 rounded-sm px-2 py-1.5 text-sm transition-colors ${
                              isChecked
                                ? "bg-accent font-medium text-accent-foreground"
                                : "text-foreground hover:bg-accent/60"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() =>
                                filterDialog.toggleCategory(cat.nama, isChecked)
                              }
                              className="size-4 rounded border-input accent-primary"
                            />
                            <span className="truncate">{cat.nama}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">Rentang Harga</span>
              <span className="text-xs font-medium tabular-nums text-muted-foreground">
                {formatRupiah(filterDialog.parsedMin)} –{" "}
                {formatRupiah(filterDialog.parsedMax)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">
                  Harga Minimum
                </label>
                <Input
                  type="number"
                  min={0}
                  max={filterDialog.safeCeiling}
                  step={5000}
                  value={filterDialog.minPrice}
                  onChange={(e) => filterDialog.setDraftMinPrice(e.target.value)}
                  onBlur={filterDialog.handleNormalizeInputs}
                  className="h-9 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">
                  Harga Maksimum
                </label>
                <Input
                  type="number"
                  min={0}
                  max={filterDialog.safeCeiling}
                  step={5000}
                  value={filterDialog.maxPrice}
                  onChange={(e) => filterDialog.setDraftMaxPrice(e.target.value)}
                  onBlur={filterDialog.handleNormalizeInputs}
                  className="h-9 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="pt-1">
              <div className="relative flex h-10 w-full items-center rounded-md border border-border bg-muted/40 px-3">
                <div className="relative h-1.5 w-full rounded-full bg-muted">
                  <div
                    className="absolute h-full rounded-full bg-primary"
                    style={{
                      left: `${Math.min(
                        100,
                        Math.max(
                          0,
                          (filterDialog.parsedMin / filterDialog.safeCeiling) *
                            100,
                        ),
                      )}%`,
                      right: `${Math.min(
                        100,
                        Math.max(
                          0,
                          100 -
                            (filterDialog.parsedMax / filterDialog.safeCeiling) *
                              100,
                        ),
                      )}%`,
                    }}
                  />
                </div>

                <input
                  type="range"
                  aria-label="Harga Minimum"
                  min={0}
                  max={filterDialog.safeCeiling}
                  step={5000}
                  value={filterDialog.parsedMin}
                  onChange={(e) =>
                    filterDialog.handleRangeMinChange(e.target.value)
                  }
                  className="pointer-events-none absolute inset-x-3 w-[calc(100%-24px)] appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-background [&::-moz-range-thumb]:shadow-xs [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-background [&::-webkit-slider-thumb]:shadow-xs [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110"
                />

                <input
                  type="range"
                  aria-label="Harga Maksimum"
                  min={0}
                  max={filterDialog.safeCeiling}
                  step={5000}
                  value={filterDialog.parsedMax}
                  onChange={(e) =>
                    filterDialog.handleRangeMaxChange(e.target.value)
                  }
                  className="pointer-events-none absolute inset-x-3 w-[calc(100%-24px)] appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-background [&::-moz-range-thumb]:shadow-xs [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-background [&::-webkit-slider-thumb]:shadow-xs [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110"
                />
              </div>

              <div className="flex justify-between px-0.5 pt-1.5 text-xs font-medium tabular-nums text-muted-foreground">
                <span>{formatRupiah(filterDialog.parsedMin)}</span>
                <span>{formatRupiah(filterDialog.parsedMax)}</span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="mt-2 flex items-center justify-between gap-2 pt-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={filterDialog.handleReset}
          >
            Reset Filter
          </Button>
          <Button type="button" onClick={filterDialog.handleApply}>
            Tampilkan Hasil
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
