import theme from "@/components/shop/layout/store-theme.module.css";
import { cn } from "@/lib/utils";

export function StorePageBanner({ title }: { title: string }) {
  return (
    <div className="border-b border-(--home-line) bg-(--home-hero) py-7 text-center sm:py-9">
      <h1 className={cn(theme.homeGutter, "text-3xl font-semibold tracking-tight sm:text-4xl")}>{title}</h1>
    </div>
  );
}
