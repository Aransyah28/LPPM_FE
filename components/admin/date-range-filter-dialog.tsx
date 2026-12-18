"use client";

import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DateRangeFilterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  draftStartDate: string;
  draftEndDate: string;
  onDraftStartChange: (val: string) => void;
  onDraftEndChange: (val: string) => void;
  onReset: () => void;
  onApply: () => void;
}

export function DateRangeFilterDialog({
  open,
  onOpenChange,
  title,
  description,
  draftStartDate,
  draftEndDate,
  onDraftStartChange,
  onDraftEndChange,
  onReset,
  onApply,
}: DateRangeFilterDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-foreground">
                Dari Tanggal
              </span>
              <DatePicker
                value={draftStartDate}
                maxDate={draftEndDate || undefined}
                placeholder="Pilih tanggal"
                onChange={onDraftStartChange}
                className="w-full"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-foreground">
                Sampai Tanggal
              </span>
              <DatePicker
                value={draftEndDate}
                minDate={draftStartDate || undefined}
                placeholder="Pilih tanggal"
                align="end"
                onChange={onDraftEndChange}
                className="w-full"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="mt-2 flex items-center justify-between gap-2 pt-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onReset();
              onOpenChange(false);
            }}
          >
            Reset Filter
          </Button>
          <Button type="button" onClick={onApply}>
            Tampilkan Hasil
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
