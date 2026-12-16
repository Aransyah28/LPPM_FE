"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useHydrated } from "@/hooks/use-hydrated";
import { getAuthToken } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

export function GuestGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const sessionValidated = useAuthStore((state) => state.sessionValidated);
  const ensureValidSession = useAuthStore((state) => state.ensureValidSession);
  const hasToken = hydrated && Boolean(getAuthToken());

  useEffect(() => {
    if (!hydrated) return;
    void ensureValidSession().then((valid) => {
      if (valid) {
        router.replace("/dashboard");
      }
    });
  }, [ensureValidSession, hydrated, router]);

  if (!hydrated || (hasToken && !sessionValidated)) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Memuat...
      </div>
    );
  }

  if (currentUserId && hasToken) return null;
  return <>{children}</>;
}
