"use client";

import * as React from "react";
import { Check, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

interface CheckboxProps {
  checked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}

export function Checkbox({
  checked = false,
  onCheckedChange,
  disabled = false,
  className,
  "aria-label": ariaLabel,
}: CheckboxProps) {
  const isChecked = checked === true;
  const isIndeterminate = checked === "indeterminate";
  const isActive = isChecked || isIndeterminate;

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isIndeterminate ? "mixed" : isChecked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!isActive)}
      data-state={isIndeterminate ? "indeterminate" : isChecked ? "checked" : "unchecked"}
      className={cn(
        "inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border shadow-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        isActive
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-background text-transparent hover:border-foreground/50",
        className,
      )}
    >
      {isIndeterminate ? (
        <Minus className="size-3 stroke-[2.5]" aria-hidden="true" />
      ) : isChecked ? (
        <Check className="size-3 stroke-[2.5]" aria-hidden="true" />
      ) : null}
    </button>
  );
}
