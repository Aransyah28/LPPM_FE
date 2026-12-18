import { BookOpen, CircleAlert, Search } from "lucide-react";
import type { ReactNode } from "react";

import { ShopFooter } from "@/components/shop/layout/shop-footer";
import theme from "@/components/shop/layout/store-theme.module.css";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const icons = { empty: BookOpen, error: CircleAlert, missing: Search };

type StoreStateProps = {
  kind: keyof typeof icons;
  title: string;
  description: string;
  children?: ReactNode;
};

export const statePrimaryAction =
  "min-h-11 gap-2 border-transparent bg-(--home-button) px-5 text-(--home-button-text) shadow-none hover:bg-(--home-button)/90";

export const stateSecondaryAction =
  "min-h-11 border-(--home-line) bg-(--home-paper) px-5 text-(--home-ink) shadow-none hover:bg-(--home-hero) hover:text-(--home-ink)";

export const statePrimaryLink = cn(buttonVariants(), statePrimaryAction);
export const stateSecondaryLink = cn(buttonVariants({ variant: "outline" }), stateSecondaryAction);

export function StoreState({
  kind, title, description, children, page = false,
}: StoreStateProps & { page?: boolean }) {
  const Icon = icons[kind];
  const Heading = page ? "h1" : "h3";

  return (
    <div className={cn(
      "grid justify-items-center gap-4 border border-(--home-line) bg-(--home-mat) px-5 text-center sm:px-8",
      page ? "w-full max-w-3xl py-12 sm:py-16" : "py-8 sm:py-10",
    )}>
      <span className="grid size-12 place-items-center rounded-full border border-(--home-line) bg-(--home-paper) text-(--home-accent)" aria-hidden="true">
        <Icon className="size-6" strokeWidth={1.5} />
      </span>
      {/* Announce failed loads without including the recovery buttons in the alert. */}
      <div role={kind === "error" ? "alert" : undefined}>
        <Heading className={cn("font-semibold tracking-tight", page ? "text-2xl sm:text-4xl" : "text-lg sm:text-xl")}>{title}</Heading>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-(--home-muted) sm:text-base">{description}</p>
      </div>
      {children && <div className="mt-1 flex flex-wrap justify-center gap-2.5">{children}</div>}
    </div>
  );
}

export function StoreStatePage(props: StoreStateProps) {
  return (
    <div className={cn(theme.storeTheme, "-mt-6")}>
      <div className={cn(theme.homeGutter, "grid min-h-[52vh] place-items-center py-10 sm:py-16")}>
        <StoreState {...props} page />
      </div>
      <ShopFooter contentClassName={theme.homeGutter} />
    </div>
  );
}
