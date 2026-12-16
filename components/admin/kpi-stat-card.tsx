import * as React from "react"

import { cn } from "@/lib/utils"

type IconTone = "blue" | "emerald" | "amber" | "slate"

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
  className,
}: KpiStatCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium leading-5 text-foreground">
          {label}
        </span>
        {Icon && (
          <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
      </div>
      <div className="space-y-1">
        <div className="text-2xl font-bold leading-8 tracking-tight tabular-nums text-foreground">
          {value}
        </div>
        {helper && (
          <p className="text-xs font-normal leading-4 text-muted-foreground">{helper}</p>
        )}
      </div>
    </div>
  )
}
