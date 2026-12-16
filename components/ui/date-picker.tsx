"use client"

import * as React from "react"
import { format } from "date-fns"
import { id as idLocale } from "date-fns/locale"
import { CalendarIcon, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface DatePickerProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  minDate?: string
  maxDate?: string
  allowClear?: boolean
  disabled?: boolean
  className?: string
  align?: "start" | "center" | "end"
}

function parseYmd(value?: string): Date | undefined {
  if (!value) return undefined
  const parts = value.split("-").map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return undefined
  const [year, month, day] = parts
  return new Date(year, month - 1, day)
}

function toYmd(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Pilih tanggal",
  minDate,
  maxDate,
  allowClear = true,
  disabled = false,
  className,
  align = "start",
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)

  const selectedDate = React.useMemo(() => parseYmd(value), [value])
  const minParsed = React.useMemo(() => parseYmd(minDate), [minDate])
  const maxParsed = React.useMemo(() => parseYmd(maxDate), [maxDate])

  const isDateDisabled = React.useCallback(
    (day: Date) => {
      const normalized = new Date(day.getFullYear(), day.getMonth(), day.getDate())
      if (minParsed && normalized < minParsed) return true
      if (maxParsed && normalized > maxParsed) return true
      return false
    },
    [minParsed, maxParsed]
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        className={cn(
          "inline-flex h-9 w-40 items-center justify-between gap-2 rounded-md border border-input bg-background px-3 text-sm font-normal shadow-xs transition-colors outline-none hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 dark:hover:bg-input/50",
          selectedDate ? "text-foreground" : "text-muted-foreground",
          className
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate tabular-nums">
          <CalendarIcon
            className={cn(
              "size-4 shrink-0",
              selectedDate ? "text-foreground" : "text-muted-foreground"
            )}
            aria-hidden="true"
          />
          <span className="truncate">
            {selectedDate
              ? format(selectedDate, "dd MMM yyyy", { locale: idLocale })
              : placeholder}
          </span>
        </span>
        {allowClear && selectedDate && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Hapus tanggal"
            onClick={(e) => {
              e.stopPropagation()
              onChange("")
              setOpen(false)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                e.stopPropagation()
                onChange("")
                setOpen(false)
              }
            }}
            className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-3" />
          </span>
        )}
      </PopoverTrigger>

      <PopoverContent align={align} sideOffset={6} className="w-auto p-0">
        <Calendar
          mode="single"
          locale={idLocale}
          selected={selectedDate}
          defaultMonth={selectedDate ?? maxParsed ?? minParsed}
          disabled={isDateDisabled}
          onSelect={(date) => {
            if (!date) return
            onChange(toYmd(date))
            setOpen(false)
          }}
        />
        <div className="flex items-center justify-between border-t border-border px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => {
              const today = new Date()
              if (!isDateDisabled(today)) {
                onChange(toYmd(today))
                setOpen(false)
              }
            }}
            className="h-7 px-2 text-xs font-medium text-foreground hover:bg-accent"
          >
            Hari ini
          </Button>
          {allowClear && selectedDate && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => {
                onChange("")
                setOpen(false)
              }}
              className="h-7 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Reset
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
