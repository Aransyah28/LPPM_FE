"use client";

import type { ReactNode } from "react";

import { statePrimaryAction } from "@/components/shop/layout/store-state";
import { Button } from "@/components/ui/button";

export function ProfileSectionHeader({
  title,
  count,
  action,
}: {
  title: string;
  count?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-(--home-line) pb-4">
      <h2 className="text-xl font-semibold tracking-tight text-(--home-ink)">
        {title}
        {count && (
          <span className="ml-2 text-sm font-normal text-(--home-muted)">
            {count}
          </span>
        )}
      </h2>
      {action}
    </div>
  );
}

export function ProfileFormActions({
  onCancel,
  submitDisabled,
}: {
  onCancel: () => void;
  submitDisabled: boolean;
}) {
  return (
    <div className="flex justify-end gap-3 border-t border-(--home-line) pt-6">
      <Button type="button" variant="ghost" onClick={onCancel}>
        Batal
      </Button>
      <Button
        type="submit"
        className={statePrimaryAction}
        disabled={submitDisabled}
      >
        Simpan Perubahan
      </Button>
    </div>
  );
}
