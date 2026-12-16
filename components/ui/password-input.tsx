"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";

import { cn } from "@/lib/utils";

import { Input } from "./input";

type PasswordInputProps = Omit<React.ComponentProps<"input">, "type"> & {
  leftIcon?: React.ElementType;
  iconClassName?: string;
};

export function PasswordInput({
  className,
  leftIcon: LeftIcon,
  iconClassName,
  ...props
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = React.useState(false);

  return (
    <div className="relative">
      {LeftIcon && (
        <LeftIcon
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-slate-500",
            iconClassName
          )}
        />
      )}
      {/* Keep right padding so text never overlaps the toggle button */}
      <Input
        type={isVisible ? "text" : "password"}
        className={cn(LeftIcon && "pl-9", "pr-10", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setIsVisible((prev) => !prev)}
        className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-slate-500 transition-colors hover:text-slate-900"
        aria-label={isVisible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
      >
        {isVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

