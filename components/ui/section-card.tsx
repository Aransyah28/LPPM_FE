import * as React from "react"

import { cn } from "@/lib/utils"

interface SectionCardProps {
  title?: React.ReactNode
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
        "rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs",
        className
      )}
    >
      {hasHeader && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            {title && (
              <h2 className="flex items-center gap-2 text-base font-semibold leading-6 text-card-foreground">
                {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                <span>{title}</span>
              </h2>
            )}
            {description && (
              <p className="text-sm font-normal leading-5 text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}
      <div className={cn("min-w-0", contentClassName)}>{children}</div>
    </section>
  )
}
