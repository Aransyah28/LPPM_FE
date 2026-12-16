"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface AdminPaginationProps {
  showingCount: number
  totalCount: number
  itemLabel: string
  currentPage: number
  totalPages: number
  pageSize?: number
  onPageChange: (page: number) => void
  className?: string
}

type PageToken = number | "ellipsis-left" | "ellipsis-right"

function buildPageTokens(current: number, total: number): PageToken[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1)
  }

  const tokens: PageToken[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)

  if (start > 2) {
    tokens.push(start === 3 ? 2 : "ellipsis-left")
  }

  for (let page = start; page <= end; page += 1) {
    tokens.push(page)
  }

  if (end < total - 1) {
    tokens.push(end === total - 2 ? total - 1 : "ellipsis-right")
  }

  tokens.push(total)
  return tokens
}

export function AdminPagination({
  showingCount,
  totalCount,
  itemLabel,
  currentPage,
  totalPages,
  pageSize,
  onPageChange,
  className,
}: AdminPaginationProps) {
  const safeTotalPages = Math.max(1, totalPages)
  const safeCurrentPage = Math.min(Math.max(1, currentPage), safeTotalPages)
  const pageTokens = buildPageTokens(safeCurrentPage, safeTotalPages)

  const rangeText = (() => {
    if (totalCount === 0 || showingCount === 0) {
      return (
        <>
          Menampilkan <span className="font-medium text-slate-900">0</span> dari{" "}
          <span className="font-medium text-slate-900">0</span> {itemLabel}
        </>
      )
    }

    if (pageSize && pageSize > 0) {
      const start = (safeCurrentPage - 1) * pageSize + 1
      const end = Math.min(totalCount, start + showingCount - 1)
      return (
        <>
          Menampilkan{" "}
          <span className="font-medium text-slate-900">
            {start}–{end}
          </span>{" "}
          dari <span className="font-medium text-slate-900">{totalCount}</span> {itemLabel}
        </>
      )
    }

    return (
      <>
        Menampilkan <span className="font-medium text-slate-900">{showingCount}</span> dari{" "}
        <span className="font-medium text-slate-900">{totalCount}</span> {itemLabel}
      </>
    )
  })()

  return (
    <div
      className={cn(
        "mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 text-xs leading-5 text-slate-600",
        className
      )}
    >
      <p className="tabular-nums font-normal text-slate-600">{rangeText}</p>

      <nav aria-label="Navigasi halaman" className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={safeCurrentPage <= 1}
          onClick={() => onPageChange(safeCurrentPage - 1)}
          className="h-8 rounded-md border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45"
        >
          <ChevronLeft className="mr-1 size-3.5" aria-hidden="true" />
          <span>Sebelumnya</span>
        </Button>

        <div className="flex items-center gap-1">
          {pageTokens.map((token) => {
            if (typeof token !== "number") {
              return (
                <span
                  key={token}
                  aria-hidden="true"
                  className="inline-flex h-8 w-7 select-none items-center justify-center text-xs font-normal text-slate-500"
                >
                  …
                </span>
              )
            }

            const isActive = token === safeCurrentPage
            return (
              <button
                key={token}
                type="button"
                aria-label={`Halaman ${token}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  if (!isActive) onPageChange(token)
                }}
                className={cn(
                  "inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-xs font-medium tabular-nums transition-colors",
                  isActive
                    ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                {token}
              </button>
            )
          })}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={safeCurrentPage >= safeTotalPages}
          onClick={() => onPageChange(safeCurrentPage + 1)}
          className="h-8 rounded-md border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45"
        >
          <span>Berikutnya</span>
          <ChevronRight className="ml-1 size-3.5" aria-hidden="true" />
        </Button>
      </nav>
    </div>
  )
}
