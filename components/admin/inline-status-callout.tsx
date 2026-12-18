import { AlertCircle, AlertTriangle } from "lucide-react";

import { cn } from "@/lib/utils";

interface InlineStatusCalloutProps {
  tone: "warning" | "danger";
  title: string;
  message: string;
  className?: string;
}

const CALLOUT_TONES = {
  warning: {
    container:
      "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200",
    iconClass: "text-amber-700 dark:text-amber-400",
    Icon: AlertTriangle,
  },
  danger: {
    container:
      "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200",
    iconClass: "text-rose-700 dark:text-rose-400",
    Icon: AlertCircle,
  },
} as const;

export function InlineStatusCallout({
  tone,
  title,
  message,
  className,
}: InlineStatusCalloutProps) {
  const { container, iconClass, Icon } = CALLOUT_TONES[tone];

  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border p-3 text-xs",
        container,
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", iconClass)} />
      <div>
        <strong className="font-semibold">{title}</strong>
        <p className="mt-0.5">{message}</p>
      </div>
    </div>
  );
}
