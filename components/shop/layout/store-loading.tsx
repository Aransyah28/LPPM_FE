import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function StoreLoading({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div role="status" className={cn("motion-reduce:[&_[data-slot=skeleton]]:animate-none", className)}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

export function BookGridSkeleton({ count, className, publication = false }: { count: number; className: string; publication?: boolean }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={cn("overflow-hidden border", publication ? "border-(--home-line) bg-(--home-paper)" : "rounded-xl border-border bg-background")}>
          <Skeleton className={cn("rounded-none", publication ? "aspect-[9/10]" : "aspect-[3/4]")} />
          <div className={cn("space-y-2.5", publication ? "px-3 py-3.5" : "p-5")}>
            <Skeleton className="h-3 w-2/5" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="size-8 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
