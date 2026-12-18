"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import storeTheme from "@/components/shop/layout/store-theme.module.css";
import storeToast from "@/components/shop/layout/store-toast.module.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminThemeRoute =
    pathname.startsWith("/admin") || pathname.startsWith("/submissions");

  useEffect(() => {
    document.documentElement.classList.toggle("admin-theme", isAdminThemeRoute);
  }, [isAdminThemeRoute]);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      {children}
      <Toaster
        // Keep concurrent toasts expanded so every visible message has its own row.
        expand
        position="top-right"
        richColors={isAdminThemeRoute}
        className={isAdminThemeRoute ? undefined : cn(storeTheme.storeTheme, storeToast.toaster)}
        toastOptions={isAdminThemeRoute ? undefined : { closeButtonAriaLabel: "Tutup notifikasi" }}
      />
    </ThemeProvider>
  );
}
