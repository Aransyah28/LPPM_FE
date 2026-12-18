"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import { StoreLoading } from "@/components/shop/layout/store-loading";
import { Skeleton } from "@/components/ui/skeleton";
import { useHydrated } from "@/hooks/use-hydrated";
import { getAuthToken } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

function isPublicShopPath(pathname: string): boolean {
  return (
    pathname === "/dashboard" ||
    pathname === "/catalog" ||
    pathname.startsWith("/catalog/")
  );
}

export function ShopRouteGuard({ children, fallback, deferFramedRoutes = false }: {
  children: ReactNode;
  fallback?: ReactNode;
  deferFramedRoutes?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const sessionValidated = useAuthStore((state) => state.sessionValidated);
  const ensureValidSession = useAuthStore((state) => state.ensureValidSession);
  const isPublic = isPublicShopPath(pathname);
  // These routes have their own guard inside the stable page frame.
  const hasOwnGuard = deferFramedRoutes && (pathname === "/cart" || pathname === "/orders");
  const hasToken = hydrated && Boolean(getAuthToken());

  useEffect(() => {
    if (!hydrated || hasOwnGuard) return;
    let active = true;
    void ensureValidSession().then((valid) => {
      if (active && !isPublic && !valid) {
        router.replace("/login");
      }
    });
    return () => { active = false; };
  }, [ensureValidSession, hasOwnGuard, hydrated, isPublic, router]);

  if (isPublic || hasOwnGuard) {
    return <>{children}</>;
  }

  if (!hydrated || !sessionValidated || !currentUserId || !hasToken) {
    if (fallback) return <>{fallback}</>;
    return (
      <StoreLoading
        label={hydrated && sessionValidated ? "Mengalihkan ke halaman login" : "Memuat sesi"}
        className="mx-auto min-h-[40vh] max-w-[1440px] px-5 py-6 md:px-8"
      >
        <Skeleton className="mb-6 h-8 w-40" />
        <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </StoreLoading>
    );
  }

  return <>{children}</>;
}
