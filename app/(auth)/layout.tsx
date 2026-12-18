"use client";

import { usePathname } from "next/navigation";

import { GuestGuard } from "@/components/guards/guest-guard";
import { ShopFooter } from "@/components/shop/layout/shop-footer";
import { ShopHeader } from "@/components/shop/layout/shop-header";
import { StoreLoading } from "@/components/shop/layout/store-loading";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function AuthFormLoading({ fields }: { fields: number }) {
  return (
    <StoreLoading label="Memuat sesi">
      <div className="space-y-5">
        <Skeleton className="mx-auto h-9 w-32" />
        <Skeleton className="mx-auto h-4 w-3/5" />
        {Array.from({ length: fields }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
        <Skeleton className="h-11 w-28" />
      </div>
    </StoreLoading>
  );
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const fields = pathname === "/register" ? 4 : pathname === "/forgot-password" || pathname === "/verify-otp" ? 1 : 2;

  return (
    <div className={cn(theme.storeTheme, "flex min-h-screen flex-col")}>
      <ShopHeader authPage />
      <main className="flex-1">
        <div className="mx-auto max-w-[680px] px-5 py-8 sm:py-12">
          <div className="min-h-96 border border-(--home-line) bg-(--home-mat) px-5 py-7 sm:px-10 sm:py-9">
            <GuestGuard fallback={<AuthFormLoading fields={fields} />}>{children}</GuestGuard>
          </div>
        </div>
      </main>
      <ShopFooter />
    </div>
  );
}
