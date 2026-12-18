"use client";

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { SectionCard } from "@/components/ui/section-card";
import { cn } from "@/lib/utils";

interface CollapsibleSectionCardProps {
  title: string;
  description?: ReactNode;
  descriptionClassName?: string;
  expanded: boolean;
  onToggle: () => void;
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}

export function CollapsibleSectionCard({
  title,
  description,
  descriptionClassName,
  expanded,
  onToggle,
  className,
  contentClassName,
  children,
}: CollapsibleSectionCardProps) {
  return (
    <SectionCard className={className}>
      <button
        type="button"
        className="flex w-full items-center justify-between text-left"
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <div>
          <h2 className="text-base font-semibold leading-6 text-foreground">
            {title}
          </h2>
          {description && (
            <p
              className={cn(
                "mt-0.5 text-sm text-muted-foreground",
                descriptionClassName,
              )}
            >
              {description}
            </p>
          )}
        </div>
        <div className="flex size-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent hover:text-foreground">
          <ChevronDown
            className={cn(
              "size-4 transition-transform duration-200",
              expanded ? "" : "-rotate-90",
            )}
          />
        </div>
      </button>

      {expanded && (
        <div
          className={cn("mt-5 border-t border-border pt-4", contentClassName)}
        >
          {children}
        </div>
      )}
    </SectionCard>
  );
}
