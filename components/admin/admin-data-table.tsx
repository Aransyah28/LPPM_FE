"use client"

import * as React from "react"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

export interface AdminTableColumn<T> {
  key: string
  header: React.ReactNode
  sortKey?: string
  align?: "left" | "center" | "right"
  numeric?: boolean
  headerClassName?: string
  cellClassName?: string
  render: (item: T) => React.ReactNode
}

interface AdminDataTableProps<T> {
  columns: AdminTableColumn<T>[]
  data: T[]
  rowKey: (item: T) => string
  emptyMessage?: string
  emptyState?: React.ReactNode
  sortField?: string
  sortDirection?: "asc" | "desc"
  onSort?: (sortKey: string) => void
  striped?: boolean
  className?: string
}

const ALIGN_CLASS = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const

export function AdminDataTable<T>({
  columns,
  data,
  rowKey,
  emptyMessage = "Tidak ada data yang tersedia.",
  emptyState,
  sortField,
  sortDirection = "asc",
  onSort,
  striped = false,
  className,
}: AdminDataTableProps<T>) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-card",
        className
      )}
    >
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => {
              const isSortable = Boolean(col.sortKey && onSort)
              const isActive = Boolean(col.sortKey && sortField === col.sortKey)
              const align = col.align ?? "left"

              return (
                <TableHead
                  key={col.key}
                  className={cn(ALIGN_CLASS[align], col.headerClassName)}
                >
                  {isSortable && col.sortKey ? (
                    <button
                      type="button"
                      onClick={() => onSort?.(col.sortKey!)}
                      className={cn(
                        "inline-flex items-center gap-1.5 text-sm font-normal text-muted-foreground transition-colors hover:text-foreground",
                        isActive && "text-foreground",
                        align === "right" && "ml-auto",
                        align === "center" && "mx-auto"
                      )}
                    >
                      <span>{col.header}</span>
                      {isActive ? (
                        sortDirection === "asc" ? (
                          <ArrowUp className="size-3.5 text-foreground" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="size-3.5 text-foreground" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="size-3.5 text-muted-foreground/60" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="py-12 text-center">
                {emptyState ?? (
                  <p className="text-sm font-medium text-muted-foreground">{emptyMessage}</p>
                )}
              </TableCell>
            </TableRow>
          ) : (
            data.map((item) => (
              <TableRow key={rowKey(item)} data-striped={striped ? "off" : undefined}>
                {columns.map((col) => (
                  <TableCell
                    key={col.key}
                    className={cn(
                      ALIGN_CLASS[col.align ?? "left"],
                      col.numeric && "tabular-nums",
                      col.cellClassName
                    )}
                  >
                    {col.render(item)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
