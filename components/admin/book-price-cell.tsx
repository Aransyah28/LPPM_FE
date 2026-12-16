import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Book } from "@/lib/types";

interface BookPriceCellProps {
  price: number;
  discount?: Book["discount"];
  align?: "left" | "right";
}

/**
 * Displays a book's active selling price and, when discounted, the struck-through
 * original price plus a semantic discount badge.
 */
export function BookPriceCell({
  price,
  discount,
  align = "left",
}: BookPriceCellProps) {
  const hasDiscount = Boolean(discount && discount.originalPrice > price);

  return (
    <div
      className={cn(
        "flex flex-col gap-1 whitespace-nowrap",
        align === "right" ? "items-end text-right" : "items-start text-left",
      )}
    >
      <span className="font-normal tabular-nums text-foreground">
        {formatRupiah(price)}
      </span>
      {hasDiscount && discount && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-1.5",
            align === "right" ? "justify-end" : "justify-start",
          )}
        >
          <span className="text-xs font-normal line-through tabular-nums text-muted-foreground">
            {formatRupiah(discount.originalPrice)}
          </span>
          <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium leading-none text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
            {discount.discountLabel}
          </span>
        </div>
      )}
    </div>
  );
}
