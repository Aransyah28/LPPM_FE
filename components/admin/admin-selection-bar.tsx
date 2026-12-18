"use client";

import type { ReactNode } from "react";

import type { AdminTableColumn } from "@/components/admin/admin-data-table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

interface AdminSelectionBarProps {
  selectedCount: number;
  itemLabel: string;
  onClear: () => void;
  children: ReactNode;
}

/**
 * Shared contextual action bar displayed above admin tables whenever rows are selected.
 */
export function AdminSelectionBar({
  selectedCount,
  itemLabel,
  onClear,
  children,
}: AdminSelectionBarProps) {
  if (selectedCount <= 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-2.5">
      <span className="text-sm font-medium tabular-nums text-foreground">
        {selectedCount} {itemLabel} dipilih
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={onClear}
        >
          Batal Pilih
        </Button>
      </div>
    </div>
  );
}

interface SelectionColumnOptions<T> {
  visibleIds: string[];
  selectedSet: Set<string>;
  getRowId: (item: T) => string;
  getRowLabel: (item: T) => string;
  selectAllLabel: string;
  onToggleRow: (id: string, checked: boolean) => void;
  onToggleVisible: (checked: boolean) => void;
}

/**
 * Builds the standardized leftmost checkbox column for multi-select AdminDataTable views.
 */
export function createSelectionColumn<T>({
  visibleIds,
  selectedSet,
  getRowId,
  getRowLabel,
  selectAllLabel,
  onToggleRow,
  onToggleVisible,
}: SelectionColumnOptions<T>): AdminTableColumn<T> {
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedSet.has(id)) && !allVisibleSelected;

  return {
    key: "select",
    header: (
      <Checkbox
        checked={allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false}
        onCheckedChange={onToggleVisible}
        aria-label={selectAllLabel}
      />
    ),
    headerClassName: "w-10",
    cellClassName: "w-10",
    render: (item) => {
      const id = getRowId(item);
      return (
        <Checkbox
          checked={selectedSet.has(id)}
          onCheckedChange={(checked) => onToggleRow(id, checked)}
          aria-label={getRowLabel(item)}
        />
      );
    },
  };
}
