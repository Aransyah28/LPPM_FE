import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface AdminFormFieldProps {
  label: ReactNode;
  htmlFor?: string;
  required?: boolean;
  requiredStyle?: "destructive-span" | "inline-asterisk";
  labelAction?: ReactNode;
  error?: string | false;
  helper?: ReactNode;
  className?: string;
  labelClassName?: string;
  children: ReactNode;
}

export function AdminFormField({
  label,
  htmlFor,
  required = false,
  requiredStyle = "destructive-span",
  labelAction,
  error,
  helper,
  className,
  labelClassName,
  children,
}: AdminFormFieldProps) {
  const labelElement = (
    <label
      htmlFor={htmlFor}
      className={cn("text-sm font-medium text-foreground", labelClassName)}
    >
      {label}
      {required &&
        (requiredStyle === "inline-asterisk" ? (
          " *"
        ) : (
          <>
            {" "}
            <span className="text-destructive">*</span>
          </>
        ))}
    </label>
  );

  return (
    <div className={cn("space-y-1.5", className)}>
      {labelAction ? (
        <div className="flex items-center justify-between gap-2">
          {labelElement}
          {labelAction}
        </div>
      ) : (
        labelElement
      )}
      {children}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
      {helper && (
        <p className="text-xs font-normal text-muted-foreground">{helper}</p>
      )}
    </div>
  );
}
