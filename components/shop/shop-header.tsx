"use client";

import { ClipboardList, LogOut, Menu, Search, ShoppingCart, UserCircle } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { CampusIcon } from "@/components/auth/campus-icon";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore } from "@/stores/cart-store";

export function ShopHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const logout = useAuthStore((state) => state.logout);
  const cartItems = useCartStore((state) => state.items);
  const isLoggedIn = Boolean(currentUserId);
  // Sum quantities so badge reflects total units, not just distinct titles.
  const cartItemCount = cartItems.reduce((total, item) => total + item.qty, 0);

  const doLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 text-slate-900 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 md:px-6">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 text-slate-900 transition-opacity hover:opacity-90"
        >
          {/* Keep the campus mark and store name in one brand block. */}
          <CampusIcon
            className="flex size-10 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white shadow-sm"
            imageClassName="size-7 object-contain"
          />
          <div className="min-w-0">
            <p className="text-base font-bold tracking-[0.04em] text-slate-900 sm:text-lg">
              LPPM UPNVJ STORE
            </p>
            <p className="text-[11px] font-medium tracking-[0.11em] text-slate-500 uppercase">
              Marketplace Publikasi Akademik
            </p>
          </div>
        </Link>

        <nav className="mr-6 hidden items-center gap-6 md:flex">
          <Link
            href="/dashboard"
            className={cn(
              "pb-1 text-sm font-medium transition-colors",
              pathname === "/dashboard"
                ? "border-b-2 border-primary text-primary"
                : "border-b-2 border-transparent text-black hover:border-primary hover:text-primary"
            )}
          >
            Beranda
          </Link>
          <Link
            href="/catalog"
            className={cn(
              "pb-1 text-sm font-medium transition-colors",
              pathname === "/catalog"
                ? "border-b-2 border-primary text-primary"
                : "border-b-2 border-transparent text-black hover:border-primary hover:text-primary"
            )}
          >
            Etalase
          </Link>
        </nav>

        <div className="flex items-center gap-2 md:gap-3">
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Cari"
            onClick={() => router.push("/catalog")}
          >
            <Search className="size-4" />
          </Button>

          {isLoggedIn ? (
            <Link
              href="/cart"
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                "relative size-10 rounded-full transition-colors",
                pathname === "/cart"
                  ? "bg-primary/10 text-primary"
                  : "text-slate-700 hover:bg-slate-100 hover:text-primary"
              )}
              aria-label="Keranjang"
            >
              <ShoppingCart className="size-5" />
              {cartItemCount > 0 ? (
                <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
                  {cartItemCount > 99 ? "99+" : cartItemCount}
                </span>
              ) : null}
            </Link>
          ) : null}

          {isLoggedIn ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon-sm" }),
                  "size-10 rounded-full text-slate-700 hover:bg-slate-100"
                )}
                aria-label="Menu"
              >
                <Menu className="size-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-52 rounded-xl border border-border bg-background p-1.5 shadow-[0px_12px_24px_-12px_rgba(15,23,42,0.22)]"
              >
                <DropdownMenuItem
                  onClick={() => router.push("/profile")}
                  className="cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium text-foreground focus:bg-muted focus:text-foreground"
                >
                  <UserCircle className="size-4" />
                  Profil
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push("/orders")}
                  className="mt-1 cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium text-foreground focus:bg-muted focus:text-foreground"
                >
                  <ClipboardList className="size-4" />
                  Lacak Pesanan
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={doLogout}
                  className="mt-1 cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium text-destructive focus:bg-destructive/10 focus:text-destructive data-[highlighted]:bg-destructive/10data-[highlighted]:text-destructive [&_svg]:!text-destructive [&_svg]:!stroke-destructive data-[highlighted]:[&_svg]:!text-destructive data-[highlighted]:[&_svg]:!stroke-destructive"
                >
                  <LogOut className="size-4" />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "h-10 rounded-full px-5"
              )}
            >
              Masuk
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
