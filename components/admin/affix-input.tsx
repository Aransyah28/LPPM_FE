"use client";

import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface AffixInputProps extends Omit<ComponentProps<typeof Input>, "prefix"> {
  prefix?: string;
  suffix?: string;
  dynamicAffixColor?: boolean;
  containerClassName?: string;
}

export function AffixInput({
  prefix,
  suffix,
  dynamicAffixColor = true,
  containerClassName,
  className,
  value,
  ...props
}: AffixInputProps) {
  const hasValue =
    typeof value === "string"
      ? value.trim().length > 0
      : value !== undefined &&
        value !== null &&
        String(value).trim().length > 0;

  const affixColorClass = dynamicAffixColor
    ? hasValue
      ? "text-foreground"
      : "text-muted-foreground"
    : "text-muted-foreground";

  return (
    <div className={cn("relative", containerClassName)}>
      {prefix && (
        <span
          className={cn(
            "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium",
            affixColorClass,
          )}
        >
          {prefix}
        </span>
      )}
      <Input
        value={value}
        className={cn(
          prefix && "pl-9",
          suffix && "pr-8",
          "tabular-nums",
          className,
        )}
        {...props}
      />
      {suffix && (
        <span
          className={cn(
            "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium",
            affixColorClass,
          )}
        >
          {suffix}
        </span>
      )}
    </div>
  );
}
