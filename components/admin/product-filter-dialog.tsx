"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronDown, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input, InputWithIcon } from "@/components/ui/input"
import { formatRupiah } from "@/lib/format"
import type { Category } from "@/lib/types"

interface ProductFilterDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: Category[]
  maxPriceCeiling: number
  appliedCategories: string[]
  appliedMinPrice: number | null
  appliedMaxPrice: number | null
  description?: string
  onApply: (filters: {
    categories: string[]
    minPrice: number | null
    maxPrice: number | null
  }) => void
  onReset: () => void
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
  const safeCeiling = Math.max(50000, maxPriceCeiling)
  const formKey = `${open ? "open" : "closed"}-${appliedCategories.join(",")}-${appliedMinPrice ?? ""}-${appliedMaxPrice ?? ""}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ProductFilterDialogForm
        key={formKey}
        onOpenChange={onOpenChange}
        categories={categories}
        maxPriceCeiling={safeCeiling}
        initialCategories={appliedCategories}
        initialMinPrice={String(appliedMinPrice ?? 0)}
        initialMaxPrice={String(appliedMaxPrice ?? safeCeiling)}
        description={description}
        onApply={onApply}
        onReset={onReset}
      />
    </Dialog>
  )
}

function parsePriceInput(raw: string, fallback: number, ceiling: number): number {
  const parsed = parseInt(raw, 10)
  if (Number.isNaN(parsed)) return fallback
  return Math.min(ceiling, Math.max(0, parsed))
}

function ProductFilterDialogForm({
  onOpenChange,
  categories,
  maxPriceCeiling,
  initialCategories,
  initialMinPrice,
  initialMaxPrice,
  description,
  onApply,
  onReset,
}: {
  onOpenChange: (open: boolean) => void
  categories: Category[]
  maxPriceCeiling: number
  initialCategories: string[]
  initialMinPrice: string
  initialMaxPrice: string
  description: string
  onApply: ProductFilterDialogProps["onApply"]
  onReset: () => void
}) {
  const [selectedCategories, setSelectedCategories] = useState<string[]>(initialCategories)
  const [categorySearchQuery, setCategorySearchQuery] = useState("")
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false)
  const [minPrice, setMinPrice] = useState(initialMinPrice)
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isCategoryDropdownOpen) return

    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCategoryDropdownOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [isCategoryDropdownOpen])

  const parsedMin = parsePriceInput(minPrice, 0, maxPriceCeiling)
  const parsedMax = Math.max(parsedMin, parsePriceInput(maxPrice, maxPriceCeiling, maxPriceCeiling))

  const matchingCategories = categories.filter((cat) =>
    cat.nama.toLowerCase().includes(categorySearchQuery.trim().toLowerCase())
  )

  const handleNormalizeInputs = () => {
    const nextMin = parsePriceInput(minPrice, 0, maxPriceCeiling)
    const nextMax = Math.max(nextMin, parsePriceInput(maxPrice, maxPriceCeiling, maxPriceCeiling))
    setMinPrice(String(nextMin))
    setMaxPrice(String(nextMax))
  }

  return (
    <DialogContent className="rounded-xl p-6 md:max-w-[480px]">
      <DialogHeader className="space-y-1.5">
        <DialogTitle className="text-base font-medium leading-6 text-slate-900">
          Filter Produk
        </DialogTitle>
        <DialogDescription className="text-xs font-normal leading-5 text-slate-600">
          {description}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-5 pt-2">
        {/* Kategori Filter */}
        <div className="space-y-1.5" ref={dropdownRef}>
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-800">Kategori</label>
            {selectedCategories.length > 0 ? (
              <button
                type="button"
                onClick={() => setSelectedCategories([])}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Bersihkan pilihan
              </button>
            ) : (
              <span className="text-xs font-normal text-slate-600">Opsional</span>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsCategoryDropdownOpen((prev) => !prev)}
              aria-expanded={isCategoryDropdownOpen}
              className="flex h-10 w-full items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 shadow-xs transition-colors hover:border-slate-400"
            >
              <span className="truncate">
                {selectedCategories.length === 0
                  ? "Semua kategori"
                  : `${selectedCategories.length} kategori dipilih`}
              </span>
              <ChevronDown
                className={`size-4 text-slate-500 transition-transform ${
                  isCategoryDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isCategoryDropdownOpen && (
              <div className="mt-1.5 w-full space-y-2 rounded-lg border border-slate-200 bg-white p-2.5 shadow-md">
                <InputWithIcon
                  icon={Search}
                  type="text"
                  placeholder="Cari kategori..."
                  value={categorySearchQuery}
                  onChange={(e) => setCategorySearchQuery(e.target.value)}
                  className="h-9 border-slate-300 text-xs focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20"
                  autoFocus
                />

                <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                  {matchingCategories.length === 0 ? (
                    <p className="py-3 text-center text-xs font-normal text-slate-600">
                      Kategori tidak ditemukan.
                    </p>
                  ) : (
                    matchingCategories.map((cat) => {
                      const isChecked = selectedCategories.includes(cat.nama)
                      return (
                        <label
                          key={cat.id}
                          className={`flex cursor-pointer select-none items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                            isChecked
                              ? "bg-blue-50 text-blue-800"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setSelectedCategories((prev) =>
                                isChecked
                                  ? prev.filter((c) => c !== cat.nama)
                                  : [...prev, cat.nama]
                              )
                            }}
                            className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="truncate">{cat.nama}</span>
                        </label>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Rentang Harga */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-800">Rentang Harga</span>
            <span className="font-medium tabular-nums text-slate-700">
              {formatRupiah(parsedMin)} – {formatRupiah(parsedMax)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-normal text-slate-600">Harga Minimum</label>
              <Input
                type="number"
                min={0}
                max={maxPriceCeiling}
                step={5000}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                onBlur={handleNormalizeInputs}
                className="h-9 text-xs tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-normal text-slate-600">Harga Maksimum</label>
              <Input
                type="number"
                min={0}
                max={maxPriceCeiling}
                step={5000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                onBlur={handleNormalizeInputs}
                className="h-9 text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="pt-1">
            <div className="relative flex h-11 w-full items-center rounded-lg border border-blue-200 bg-slate-50 px-3">
              <div className="relative h-1.5 w-full rounded-full bg-slate-200">
                <div
                  className="absolute h-full rounded-full bg-blue-600"
                  style={{
                    left: `${Math.min(100, Math.max(0, (parsedMin / maxPriceCeiling) * 100))}%`,
                    right: `${Math.min(100, Math.max(0, 100 - (parsedMax / maxPriceCeiling) * 100))}%`,
                  }}
                />
              </div>

              <input
                type="range"
                aria-label="Harga Minimum"
                min={0}
                max={maxPriceCeiling}
                step={5000}
                value={parsedMin}
                onChange={(e) => {
                  const val = Math.min(Number(e.target.value), Math.max(0, parsedMax - 5000))
                  setMinPrice(String(Math.max(0, val)))
                }}
                className="pointer-events-none absolute inset-x-3 w-[calc(100%-24px)] appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-blue-600 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-md [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-600 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110"
              />

              <input
                type="range"
                aria-label="Harga Maksimum"
                min={0}
                max={maxPriceCeiling}
                step={5000}
                value={parsedMax}
                onChange={(e) => {
                  const val = Math.max(Number(e.target.value), Math.min(maxPriceCeiling, parsedMin + 5000))
                  setMaxPrice(String(Math.min(maxPriceCeiling, val)))
                }}
                className="pointer-events-none absolute inset-x-3 w-[calc(100%-24px)] appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-blue-600 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-md [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-600 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110"
              />
            </div>

            <div className="flex justify-between px-0.5 pt-1.5 text-xs font-medium tabular-nums text-slate-600">
              <span>{formatRupiah(parsedMin)}</span>
              <span>{formatRupiah(parsedMax)}</span>
            </div>
          </div>
        </div>
      </div>

      <DialogFooter className="mt-6 flex items-center justify-between gap-3 pt-2 sm:justify-between">
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => {
            setIsCategoryDropdownOpen(false)
            onReset()
            onOpenChange(false)
          }}
          className="border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Reset Filter
        </Button>
        <Button
          type="button"
          size="md"
          onClick={() => {
            setIsCategoryDropdownOpen(false)
            const finalMin = parsePriceInput(minPrice, 0, maxPriceCeiling)
            const finalMax = Math.max(
              finalMin,
              parsePriceInput(maxPrice, maxPriceCeiling, maxPriceCeiling)
            )
            onApply({
              categories: selectedCategories,
              minPrice: finalMin > 0 ? finalMin : null,
              maxPrice: finalMax < maxPriceCeiling ? finalMax : null,
            })
            onOpenChange(false)
          }}
          className="bg-blue-600 text-xs font-medium text-white hover:bg-blue-700"
        >
          Tampilkan Hasil
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
