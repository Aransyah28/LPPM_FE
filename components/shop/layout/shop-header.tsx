"use client";

import { ClipboardList, LogOut, Menu, Search, ShoppingCart, UserCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { CampusIcon } from "@/components/shared/campus-icon";
import { ProductSearchDialog } from "@/components/shop/catalog/product-search-dialog";
import theme from "@/components/shop/layout/store-theme.module.css";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore } from "@/stores/cart-store";

export function ShopHeader({ authPage = false, storePage = false }: { authPage?: boolean; storePage?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const logout = useAuthStore((state) => state.logout);
  const cartItems = useCartStore((state) => state.items);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const isLoggedIn = Boolean(currentUserId);
  const isHome = pathname === "/dashboard";
  const isLogin = pathname === "/login";
  const isCatalog = pathname === "/catalog";
  const isCatalogSection = isCatalog || pathname.startsWith("/catalog/");
  const isCart = pathname === "/cart";
  const usesStoreGutter = !authPage || Boolean(storePage);
  const usesStoreTheme = true;
  // Count distinct book items in the cart rather than summing unit quantities.
  const cartItemCount = cartItems.length;

  const doLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <header className={cn(
      "sticky top-0 z-30 border-b text-slate-900",
      usesStoreTheme ? "border-[#deded3] bg-[#fffefb]" : "border-slate-200 bg-white/80 backdrop-blur-md",
    )}>
      <div className={cn(
        "relative mx-auto flex w-full items-center justify-between gap-4",
        usesStoreTheme ? "h-[72px] md:h-24" : "h-16",
        usesStoreGutter ? theme.homeGutter : authPage ? "max-w-[1560px] px-5 sm:px-8 lg:px-10" : "max-w-[1440px] px-4 md:px-6",
      )}>
        <Link
          href="/dashboard"
          className="flex items-center gap-3 text-slate-900 transition-opacity hover:opacity-90"
        >
          {/* Keep the campus mark and store name in one brand block. */}
          {usesStoreTheme ? (
            <Image
              src="/images/icon_campus.webp"
              alt=""
              width={36}
              height={36}
              loading="eager"
              className="size-9 shrink-0 object-contain"
            />
          ) : (
            <CampusIcon
              className="flex size-10 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white shadow-sm"
              imageClassName="size-7 object-contain"
            />
          )}
          <div className="min-w-0">
            <p className={cn(
              "font-bold text-slate-900",
              usesStoreTheme ? "text-sm tracking-tight sm:text-base" : "text-base tracking-[0.04em] sm:text-lg",
            )}>
              LPPM UPNVJ STORE
            </p>
            <p className={cn(
              "text-[11px] font-medium text-slate-500",
              usesStoreTheme ? "hidden sm:block" : "tracking-[0.11em] uppercase",
            )}>
              Marketplace Publikasi Akademik
            </p>
          </div>
        </Link>

        <nav className={cn(
          "hidden items-center gap-6 md:flex",
          usesStoreTheme ? "absolute left-1/2 -translate-x-1/2 lg:gap-9" : "mr-6",
        )}>
          <Link
            href="/dashboard"
            aria-current={isHome ? "page" : undefined}
            className={cn(
              "pb-1 text-sm font-medium transition-colors",
              isHome
                ? "border-b-2 border-[#9b4833] text-[#9b4833]"
                : "border-b-2 border-transparent text-[#232b25] hover:border-[#9b4833] hover:text-[#9b4833]"
            )}
          >
            Beranda
          </Link>
          <Link
            href="/catalog"
            aria-current={isCatalog ? "page" : undefined}
            className={cn(
              "pb-1 text-sm font-medium transition-colors",
              isCatalogSection
                ? "border-b-2 border-[#9b4833] text-[#9b4833]"
                : "border-b-2 border-transparent text-[#232b25] hover:border-[#9b4833] hover:text-[#9b4833]"
            )}
          >
            Etalase
          </Link>
        </nav>

        <div className="flex items-center gap-2 md:gap-3">
          <Button
            variant="ghost"
            size="icon-sm"
            className="size-10 rounded-full text-[#232b25] hover:bg-[#eef3ee] hover:text-[#9b4833]"
            aria-label="Cari buku"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="size-4" />
          </Button>

          {/* Reserve the account area so the navbar stays in place during hydration. */}
          <div className="flex min-w-[5.5rem] items-center justify-end gap-2 md:min-w-[5.75rem] md:gap-3">
          {hydrated && isLoggedIn ? (
            <Link
              href="/cart"
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                "relative size-10 rounded-full transition-colors",
                isCart
                  ? "bg-[#eef3ee] text-[#9b4833] hover:bg-[#eef3ee] hover:text-[#9b4833]"
                  : "text-[#232b25] hover:bg-[#eef3ee] hover:text-[#9b4833]"
              )}
              aria-label="Keranjang"
            >
              <ShoppingCart className="size-5" />
              {cartItemCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#263c32] px-1 text-[10px] font-semibold leading-none text-[#fffefb] tabular-nums">
                  {cartItemCount > 99 ? "99+" : cartItemCount}
                </span>
              ) : null}
            </Link>
          ) : null}

          {hydrated && (isLoggedIn ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon-sm" }),
                  "size-10 rounded-full text-[#232b25] hover:bg-[#eef3ee] hover:text-[#9b4833]"
                )}
                aria-label="Menu"
              >
                <Menu className="size-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-52 rounded-none border border-[#deded3] bg-[#fffefb] p-1.5 text-[#232b25] shadow-[0px_12px_24px_-12px_rgba(35,43,37,0.18)]"
              >
                <DropdownMenuItem
                  onClick={() => router.push("/profile")}
                  className="cursor-pointer rounded-none px-3 py-2.5 text-sm font-medium text-[#232b25] focus:bg-[#eef3ee] focus:text-[#9b4833]"
                >
                  <UserCircle className="size-4" />
                  Profil
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push("/orders")}
                  className="mt-1 cursor-pointer rounded-none px-3 py-2.5 text-sm font-medium text-[#232b25] focus:bg-[#eef3ee] focus:text-[#9b4833]"
                >
                  <ClipboardList className="size-4" />
                  Lacak Pesanan
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={doLogout}
                  className="mt-1 cursor-pointer rounded-none px-3 py-2.5 text-sm font-medium text-destructive focus:bg-destructive/10 focus:text-destructive data-[highlighted]:bg-destructive/10 data-[highlighted]:text-destructive [&_svg]:!text-destructive [&_svg]:!stroke-destructive data-[highlighted]:[&_svg]:!text-destructive data-[highlighted]:[&_svg]:!stroke-destructive"
                >
                  <LogOut className="size-4" />
                  Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link
              href="/login"
              aria-current={isLogin ? "page" : undefined}
              className={cn(
                buttonVariants({ variant: usesStoreTheme ? "outline" : "default", size: "sm" }),
                usesStoreTheme ? "h-9 rounded-sm border-[#deded3] bg-transparent px-4 text-slate-900 hover:bg-[#eef3ee] hover:text-slate-900" : "h-10 rounded-full px-5",
                isLogin && "border-[#9b4833] text-[#9b4833]"
              )}
            >
              Masuk
            </Link>
          ))}
          </div>
        </div>
      </div>

      <ProductSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  );
}
