"use client";

import { Skeleton } from "@/components/ui/skeleton";

function getSkeletonVariant(path: string): "dashboard" | "detail" | "form" | "table" {
  if (path === "/admin" || path === "/admin/" || path.startsWith("/admin/reports")) {
    return "dashboard";
  }
  if (
    path.startsWith("/admin/products/new") ||
    /^\/admin\/products\/[^/]+\/edit/.test(path) ||
    path.startsWith("/admin/settings")
  ) {
    return "form";
  }
  if (path.startsWith("/admin/submissions/") || path.startsWith("/admin/orders/")) {
    return "detail";
  }
  return "table";
}

export function AdminContentSkeleton({ path = "/admin" }: { path?: string }) {
  const variant = getSkeletonVariant(path);

  if (variant === "dashboard") {
    return (
      <div className="space-y-6" role="status" aria-label="Memuat data admin">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-9 w-36 rounded-md" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200/80 bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="size-8 rounded-lg" />
              </div>
              <Skeleton className="h-7 w-20" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200/80 bg-white p-5 space-y-4"
            >
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-56" />
              </div>
              <Skeleton className="h-52 w-full rounded-lg" />
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 space-y-4">
          <Skeleton className="h-4 w-40" />
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-2">
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "form") {
    return (
      <div className="space-y-6" role="status" aria-label="Memuat data admin">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-6 space-y-6">
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-64" />
          </div>
          <div className="space-y-5 max-w-2xl">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
            ))}
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div className="space-y-6" role="status" aria-label="Memuat data admin">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-36 rounded-md" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
          <div className="rounded-xl border border-slate-200/80 bg-white p-6 space-y-5">
            <Skeleton className="h-5 w-40" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-6 space-y-4">
            <Skeleton className="h-5 w-36" />
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" role="status" aria-label="Memuat data admin">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-9 w-32 rounded-md" />
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6 space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Skeleton className="h-10 w-full max-w-sm rounded-md" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-36 rounded-md" />
            <Skeleton className="h-9 w-32 rounded-md" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-5 gap-4 border-b border-slate-100 pb-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="ml-auto h-3 w-14" />
          </div>

          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="grid grid-cols-5 items-center gap-4 border-b border-slate-100 py-3 last:border-b-0"
            >
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-44 max-w-full" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-24 rounded-full" />
              <div className="ml-auto flex gap-2">
                <Skeleton className="h-8 w-20 rounded-md" />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <Skeleton className="h-3.5 w-36" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-8 w-24 rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminShellSkeleton({ path = "/admin" }: { path?: string }) {
  return (
    <div className="flex min-h-screen bg-[#f8fafc]">
      <aside className="hidden md:flex h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white">
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
          <Skeleton className="size-6 rounded-md" />
        </div>

        <div className="flex-1 space-y-2 px-3 py-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-lg" />
          ))}
        </div>

        <div className="border-t border-slate-100 p-3 space-y-2">
          <div className="flex items-center gap-2.5 p-2">
            <Skeleton className="size-8 rounded-full" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2.5 w-32" />
            </div>
          </div>
          <Skeleton className="h-8 w-full rounded-lg" />
          <Skeleton className="h-8 w-full rounded-lg" />
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center border-b border-slate-200/80 bg-white px-6 sm:px-8">
          <Skeleton className="h-4 w-48" />
        </header>
        <main className="flex-1 overflow-y-auto p-6 sm:p-8">
          <AdminContentSkeleton path={path} />
        </main>
      </div>
    </div>
  );
}
