"use client";

import type { ElementType, ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface AdminSegmentedControlItem<T extends string | number> {
  value: T;
  label: ReactNode;
  icon?: ElementType;
  count?: number;
}

interface AdminSegmentedControlProps<T extends string | number> {
  mode?: "tablist" | "group" | "plain";
  items: readonly AdminSegmentedControlItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
  buttonClassName?: string;
}

export function AdminSegmentedControl<T extends string | number>({
  mode = "tablist",
  items,
  value,
  onChange,
  ariaLabel,
  className,
  buttonClassName,
}: AdminSegmentedControlProps<T>) {
  return (
    <div
      role={mode === "plain" ? undefined : mode}
      aria-label={mode === "plain" ? undefined : ariaLabel}
      className={cn(
        "inline-flex h-9 items-center rounded-lg bg-muted p-1 text-sm font-medium",
        className,
      )}
    >
      {items.map((item) => {
        const isActive = value === item.value;
        const Icon = item.icon;
        const hasDecorations = Boolean(Icon) || item.count !== undefined;

        return (
          <button
            key={String(item.value)}
            type="button"
            role={mode === "tablist" ? "tab" : undefined}
            aria-selected={mode === "tablist" ? isActive : undefined}
            aria-pressed={mode === "group" ? isActive : undefined}
            onClick={() => onChange(item.value)}
            className={cn(
              hasDecorations && "inline-flex items-center gap-1.5",
              "rounded-md px-3 py-1 text-xs font-medium transition-all",
              isActive
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
              buttonClassName,
            )}
          >
            {hasDecorations ? (
              <>
                {Icon && <Icon className="size-3.5" aria-hidden="true" />}
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span
                    className={cn(
                      "tabular-nums",
                      isActive
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground",
                    )}
                  >
                    ({item.count})
                  </span>
                )}
              </>
            ) : (
              item.label
            )}
          </button>
        );
      })}
    </div>
  );
}
