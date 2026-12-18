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
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: number[]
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
  pageSize: _pageSize,
  onPageChange,
  onPageSizeChange: _onPageSizeChange,
  pageSizeOptions: _pageSizeOptions,
  className,
}: AdminPaginationProps) {
  void _pageSize
  void _onPageSizeChange
  void _pageSizeOptions
  const safeTotalPages = Math.max(1, totalPages)
  const safeCurrentPage = Math.min(Math.max(1, currentPage), safeTotalPages)
  const pageTokens = buildPageTokens(safeCurrentPage, safeTotalPages)

  const displayShowingCount = totalCount === 0 || showingCount === 0 ? 0 : showingCount
  const rangeText = (
    <>
      Menampilkan <span className="font-medium text-foreground">{displayShowingCount}</span> dari{" "}
      <span className="font-medium text-foreground">{totalCount}</span> {itemLabel}
    </>
  )

  return (
    <div
      className={cn(
        "mt-4 flex flex-wrap items-center justify-between gap-4 pt-2 text-sm leading-5 text-muted-foreground",
        className
      )}
    >
      <p className="text-xs font-normal tabular-nums text-muted-foreground">{rangeText}</p>

      <div className="flex flex-wrap items-center gap-4 lg:gap-6">

        <nav aria-label="Navigasi halaman" className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={safeCurrentPage <= 1}
            onClick={() => onPageChange(safeCurrentPage - 1)}
            className="h-8 px-2.5 text-xs font-medium"
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            <span>Sebelumnya</span>
          </Button>

          <div className="flex items-center gap-1">
            {pageTokens.map((token) => {
              if (typeof token !== "number") {
                return (
                  <span
                    key={token}
                    aria-hidden="true"
                    className="inline-flex h-8 w-7 select-none items-center justify-center text-xs text-muted-foreground"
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
                    "inline-flex size-8 items-center justify-center rounded-md border text-xs font-medium tabular-nums transition-colors",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground shadow-xs"
                      : "border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground"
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
            className="h-8 px-2.5 text-xs font-medium"
          >
            <span>Berikutnya</span>
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Button>
        </nav>
      </div>
    </div>
  )
}
