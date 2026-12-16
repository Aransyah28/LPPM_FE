"use client"

import { useEffect, useState } from "react"
import { Search, X } from "lucide-react"
import { useDebouncedCallback } from "use-debounce"

import { Input } from "@/components/ui/input"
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
  delayMs = 1500,
  className,
  containerClassName,
}: DebouncedSearchInputProps) {
  const [localValue, setLocalValue] = useState(initialValue)

  const debouncedNotify = useDebouncedCallback((next: string) => {
    onDebouncedChange(next)
  }, delayMs)

  useEffect(() => {
    return () => {
      debouncedNotify.cancel()
    }
  }, [debouncedNotify])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value
    setLocalValue(next)
    debouncedNotify(next)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      debouncedNotify.flush()
    }
  }

  const handleClear = () => {
    debouncedNotify.cancel()
    setLocalValue("")
    onDebouncedChange("")
  }

  return (
    <div className={cn("relative w-full", containerClassName)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
      />
      <Input
        type="text"
        value={localValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={cn("pl-9 pr-9", className)}
      />
      {localValue && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Bersihkan pencarian"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
