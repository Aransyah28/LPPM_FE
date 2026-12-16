"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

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

export function ShopRouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const sessionValidated = useAuthStore((state) => state.sessionValidated);
  const ensureValidSession = useAuthStore((state) => state.ensureValidSession);
  const isPublic = isPublicShopPath(pathname);
  const hasToken = hydrated && Boolean(getAuthToken());

  useEffect(() => {
    if (!hydrated) return;
    void ensureValidSession().then((valid) => {
      if (!isPublic && !valid) {
        router.replace("/login");
      }
    });
  }, [ensureValidSession, hydrated, isPublic, router]);

  if (isPublic) {
    return <>{children}</>;
  }

  if (!hydrated || !sessionValidated) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
        Memuat sesi...
      </div>
    );
  }

  if (!currentUserId || !hasToken) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
        Mengalihkan ke halaman login...
      </div>
    );
  }

  return <>{children}</>;
}
