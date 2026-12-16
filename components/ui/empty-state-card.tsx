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
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-medium leading-5 text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-xs font-normal leading-5 text-slate-600">
        {description}
      </p>
      {ctaLabel && ctaHref && (
        <Link
          href={ctaHref}
          className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-blue-600 px-4 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
        >
          {ctaLabel}
        </Link>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
