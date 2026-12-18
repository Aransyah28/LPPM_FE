"use client";

import type { ReactNode } from "react";
import { Filter, RotateCcw } from "lucide-react";

import { DebouncedSearchInput } from "@/components/admin/debounced-search-input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AdminTableToolbarSearchProps {
  resetKey?: string | number;
  initialValue?: string;
  placeholder?: string;
  onDebouncedChange: (value: string) => void;
  containerClassName?: string;
}

interface AdminTableToolbarProps {
  className?: string;
  searchProps: AdminTableToolbarSearchProps;
  filterButton?: {
    onClick: () => void;
    activeCount: number;
  };
  showReset?: boolean;
  onReset?: () => void;
  rightContent?: ReactNode;
}

export function AdminTableToolbar({
  className,
  searchProps,
  filterButton,
  showReset = false,
  onReset,
  rightContent,
}: AdminTableToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <DebouncedSearchInput
          key={searchProps.resetKey}
          initialValue={searchProps.initialValue}
          placeholder={searchProps.placeholder}
          onDebouncedChange={searchProps.onDebouncedChange}
          containerClassName={searchProps.containerClassName ?? "w-72 lg:w-80"}
        />

        {filterButton && (
          <Button
            type="button"
            variant="outline"
            onClick={filterButton.onClick}
            className="border-dashed"
          >
            <Filter className="size-4" aria-hidden="true" />
            <span>Filter</span>
            {filterButton.activeCount > 0 && (
              <span className="ml-1 rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold tabular-nums text-foreground">
                {filterButton.activeCount}
              </span>
            )}
          </Button>
        )}

        {showReset && onReset && (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={onReset}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        )}
      </div>

      {rightContent}
    </div>
  );
}
