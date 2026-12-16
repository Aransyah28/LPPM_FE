import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-input bg-white px-3 py-1.5 text-sm leading-5 text-slate-900 transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-slate-500 focus-visible:border-blue-500 focus-visible:ring-3 focus-visible:ring-blue-500/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

interface InputWithIconProps extends React.ComponentProps<"input"> {
  icon: React.ElementType
  containerClassName?: string
  iconClassName?: string
}

function InputWithIcon({
  icon: Icon,
  containerClassName,
  iconClassName,
  className,
  ...props
}: InputWithIconProps) {
  return (
    <div className={cn("relative w-full", containerClassName)}>
      <Icon
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500",
          iconClassName
        )}
      />
      <Input className={cn("pl-9", className)} {...props} />
    </div>
  )
}

export { Input, InputWithIcon }
