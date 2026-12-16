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
          "inline-flex h-10 w-40 items-center justify-between gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 shadow-xs transition-colors outline-none hover:border-slate-400 focus-visible:border-blue-500 focus-visible:ring-3 focus-visible:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50",
          !selectedDate && "font-normal text-slate-500",
          className
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate tabular-nums">
          <CalendarIcon className="size-3.5 shrink-0 text-slate-500" aria-hidden="true" />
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
            className="rounded p-0.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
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
        <div className="flex items-center justify-between border-t border-slate-200 px-3 py-2">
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
            className="h-7 px-2 text-xs font-medium text-blue-700 hover:bg-blue-50 hover:text-blue-800"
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
              className="h-7 px-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Reset
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
