import * as React from "react"

import { cn } from "@/lib/utils"

interface SectionCardProps {
  title?: string
  description?: string
  icon?: React.ElementType
  headerAction?: React.ReactNode
  children: React.ReactNode
  className?: string
  contentClassName?: string
}

export function SectionCard({
  title,
  description,
  icon: Icon,
  headerAction,
  children,
  className,
  contentClassName,
}: SectionCardProps) {
  const hasHeader = Boolean(title || description || headerAction)

  return (
    <section
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-6 shadow-xs",
        className
      )}
    >
      {hasHeader && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div className="space-y-1">
            {title && (
              <h2 className="flex items-center gap-2 text-base font-medium leading-6 text-slate-900">
                {Icon && <Icon className="size-4 shrink-0 text-blue-600" aria-hidden="true" />}
                <span>{title}</span>
              </h2>
            )}
            {description && (
              <p className="text-xs font-normal leading-5 text-slate-600">
                {description}
              </p>
            )}
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}
      <div className={contentClassName}>{children}</div>
    </section>
  )
}
