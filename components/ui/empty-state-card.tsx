import Link from "next/link"
import * as React from "react"

import { cn } from "@/lib/utils"

interface EmptyStateCardProps {
  icon: React.ElementType
  title: string
  description: string
  ctaLabel?: string
  ctaHref?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyStateCard({
  icon: Icon,
  title,
  description,
  ctaLabel,
  ctaHref,
  action,
  className,
}: EmptyStateCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold leading-5 text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm font-normal leading-5 text-muted-foreground">
        {description}
      </p>
      {ctaLabel && ctaHref && (
        <Link
          href={ctaHref}
          className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
        >
          {ctaLabel}
        </Link>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
