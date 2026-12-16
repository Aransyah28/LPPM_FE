"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useHydrated } from "@/hooks/use-hydrated";
import { adminToken } from "@/stores/admin-store";

export function AdminGuestGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const signedIn = hydrated && Boolean(adminToken());

  useEffect(() => {
    if (hydrated && signedIn) {
      router.replace("/admin/pengajuan");
    }
  }, [signedIn, hydrated, router]);

  if (!hydrated) {
    return null;
  }

  if (signedIn) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Mengarahkan ke dashboard admin...
      </div>
    );
  }

  return <>{children}</>;
}

