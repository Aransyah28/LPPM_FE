import * as React from "react"

import { cn } from "@/lib/utils"

type IconTone = "blue" | "emerald" | "amber" | "slate"

const ICON_TONE_CLASS: Record<IconTone, string> = {
  blue: "bg-blue-50 text-blue-700",
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-800",
  slate: "bg-slate-100 text-slate-700",
}

interface KpiStatCardProps {
  label: string
  value: React.ReactNode
  helper?: React.ReactNode
  icon?: React.ElementType
  iconTone?: IconTone
  className?: string
}

export function KpiStatCard({
  label,
  value,
  helper,
  icon: Icon,
  iconTone = "blue",
  className,
}: KpiStatCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium leading-4 text-slate-600">
          {label}
        </span>
        {Icon && (
          <div
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg",
              ICON_TONE_CLASS[iconTone]
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="mt-3 space-y-1">
        <div className="text-2xl font-medium leading-8 tracking-tight tabular-nums text-slate-900">
          {value}
        </div>
        {helper && (
          <p className="text-xs leading-4 text-slate-600">{helper}</p>
        )}
      </div>
    </div>
  )
}
