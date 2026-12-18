import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1.5 text-sm leading-5 text-foreground shadow-xs transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:disabled:bg-input/60 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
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
          "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground",
          iconClassName
        )}
      />
      <Input className={cn("pl-9", className)} {...props} />
    </div>
  )
}

export { Input, InputWithIcon }
