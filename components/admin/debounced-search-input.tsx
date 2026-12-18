"use client"

import { Search, X } from "lucide-react"

import { Input } from "@/components/ui/input"
import { useDebouncedSearch } from "@/hooks/use-debounced-search"
import { cn } from "@/lib/utils"

interface DebouncedSearchInputProps {
  initialValue?: string
  onDebouncedChange: (value: string) => void
  placeholder?: string
  delayMs?: number
  className?: string
  containerClassName?: string
}

export function DebouncedSearchInput({
  initialValue = "",
  onDebouncedChange,
  placeholder = "Cari...",
  delayMs,
  className,
  containerClassName,
}: DebouncedSearchInputProps) {
  const search = useDebouncedSearch(onDebouncedChange, initialValue, delayMs)

  return (
    <div className={cn("relative w-full", containerClassName)}>
      <Search
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2",
          search.value ? "text-foreground" : "text-muted-foreground"
        )}
      />
      <Input
        type="text"
        value={search.value}
        onChange={search.onChange}
        onKeyDown={search.onKeyDown}
        placeholder={placeholder}
        className={cn("h-9 pl-9 pr-9 text-sm", className)}
      />
      {search.value && (
        <button
          type="button"
          onClick={search.clear}
          aria-label="Bersihkan pencarian"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
