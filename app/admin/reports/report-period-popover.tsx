"use client";

import { Calendar, Check, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { REPORT_PERIOD_OPTIONS, type ReportPeriodPreset } from "@/lib/admin/report-utils";

interface ReportPeriodPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  period: ReportPeriodPreset;
  activePeriodLabel: string;
  customStart: string;
  customEnd: string;
  hasNonDefaultFilter: boolean;
  onPeriodSelect: (period: ReportPeriodPreset) => void;
  onCustomStartChange: (val: string | undefined) => void;
  onCustomEndChange: (val: string | undefined) => void;
  onReset: () => void;
}

export function ReportPeriodPopover({
  open,
  onOpenChange,
  period,
  activePeriodLabel,
  customStart,
  customEnd,
  hasNonDefaultFilter,
  onPeriodSelect,
  onCustomStartChange,
  onCustomEndChange,
  onReset,
}: ReportPeriodPopoverProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium text-foreground shadow-xs transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30">
        <Calendar className="size-4 text-foreground" />
        <span>{activePeriodLabel}</span>
        <ChevronDown
          className={`size-3.5 text-foreground/70 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </PopoverTrigger>

      <PopoverContent align="end" sideOffset={6} className="w-80 space-y-3 p-3.5">
        <div className="flex items-start justify-between gap-2 border-b border-border pb-2.5">
          <div>
            <h4 className="text-xs font-semibold text-foreground">Pilih Periode</h4>
            <p className="mt-0.5 text-xs font-normal leading-4 text-muted-foreground">
              Periode analisis metrik &amp; grafik.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={!hasNonDefaultFilter}
            onClick={onReset}
            className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            Reset
          </Button>
        </div>

        <div className="space-y-1.5">
          <p className="px-1 text-xs font-normal text-muted-foreground">
            By Template
          </p>
          <div className="space-y-1">
            {REPORT_PERIOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onPeriodSelect(option.value)}
                className={`flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm transition-colors ${
                  period === option.value
                    ? "bg-accent font-medium text-accent-foreground"
                    : "font-normal text-foreground hover:bg-accent/60"
                }`}
              >
                <span>{option.label}</span>
                {period === option.value && <Check className="size-3.5 text-foreground" />}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 border-t border-border pt-2.5">
          <button
            type="button"
            onClick={() => onPeriodSelect("kustom")}
            className="flex w-full items-center justify-between rounded-sm px-1 py-1 text-left text-xs font-normal text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>Custom</span>
            {period === "kustom" && <Check className="size-3.5 text-foreground" />}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className="block text-xs font-medium text-foreground">
                Dari Tanggal
              </span>
              <DatePicker
                value={customStart}
                maxDate={customEnd || undefined}
                allowClear={false}
                placeholder="Pilih tanggal"
                onChange={onCustomStartChange}
                className="w-full"
              />
            </div>
            <div className="space-y-1">
              <span className="block text-xs font-medium text-foreground">
                Sampai Tanggal
              </span>
              <DatePicker
                value={customEnd}
                minDate={customStart || undefined}
                allowClear={false}
                placeholder="Pilih tanggal"
                align="end"
                onChange={onCustomEndChange}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
