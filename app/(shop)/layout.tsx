import { ShopRouteGuard } from "@/components/guards/shop-route-guard";
import { ShopHeader } from "@/components/shop/layout/shop-header";
import theme from "@/components/shop/layout/store-theme.module.css";
import { cn } from "@/lib/utils";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn(theme.storeTheme, "min-h-screen")}>
      <ShopHeader />
      {/* Keep store navigation visible while protected pages check the session. */}
      <main className="w-full px-0 pt-6">
        <ShopRouteGuard deferFramedRoutes>
          {children}
        </ShopRouteGuard>
      </main>
    </div>
  );
}
