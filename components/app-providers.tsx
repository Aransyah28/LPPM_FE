"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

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
      <Toaster richColors position="top-right" />
    </ThemeProvider>
  );
}
