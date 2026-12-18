"use client";

import { useRef, type ReactNode } from "react";
import { FileText, Upload } from "lucide-react";

import { cn } from "@/lib/utils";

interface FileAssetRowProps {
  title: string;
  meta: string;
  badgeLabel?: string;
  actions?: ReactNode;
  containerClassName?: string;
  headerClassName?: string;
  bodyGapClassName?: string;
  textWrapperClassName?: string;
  titleLeadingClassName?: string;
  metaClassName?: string;
  inlinePreviewUrl?: string;
  inlinePreviewAlt?: string;
  inlinePreviewMaxHeightClassName?: string;
}

export function FileAssetRow({
  title,
  meta,
  badgeLabel,
  actions,
  containerClassName,
  headerClassName,
  bodyGapClassName,
  textWrapperClassName,
  titleLeadingClassName,
  metaClassName,
  inlinePreviewUrl,
  inlinePreviewAlt,
  inlinePreviewMaxHeightClassName,
}: FileAssetRowProps) {
  return (
    <div className={cn("rounded-lg border border-border", containerClassName)}>
      <div
        className={cn(
          "flex items-center justify-between gap-3",
          headerClassName,
        )}
      >
        <div
          className={cn("flex min-w-0 items-center gap-3", bodyGapClassName)}
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
            <FileText className="size-4" />
          </div>
          <div className={cn("min-w-0", textWrapperClassName)}>
            {badgeLabel ? (
              <div className="flex items-center gap-2">
                <p
                  className={cn(
                    "truncate text-sm font-medium text-foreground",
                    titleLeadingClassName,
                  )}
                >
                  {title}
                </p>
                <span className="shrink-0 rounded-md border border-border bg-background px-2 py-0.5 text-xs font-medium text-foreground">
                  {badgeLabel}
                </span>
              </div>
            ) : (
              <p
                className={cn(
                  "truncate text-sm font-medium text-foreground",
                  titleLeadingClassName,
                )}
              >
                {title}
              </p>
            )}
            <p
              className={cn(
                "text-xs font-normal text-muted-foreground",
                metaClassName,
              )}
            >
              {meta}
            </p>
          </div>
        </div>

        {actions}
      </div>

      {inlinePreviewUrl && (
        <div className="flex items-center justify-center border-t border-border p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={inlinePreviewUrl}
            alt={inlinePreviewAlt ?? title}
            className={cn(
              "h-auto max-h-[340px] w-auto max-w-full rounded-md border border-border bg-background object-contain",
              inlinePreviewMaxHeightClassName,
            )}
          />
        </div>
      )}
    </div>
  );
}

interface PdfPreviewDropzoneProps {
  uploading?: boolean;
  isDragging: boolean;
  onDragStateChange: (dragging: boolean) => void;
  onSelectFiles: (files: FileList | null) => void | Promise<void>;
  hasError?: boolean;
  title?: string;
  subtitle?: string;
  className?: string;
}

export function PdfPreviewDropzone({
  uploading = false,
  isDragging,
  onDragStateChange,
  onSelectFiles,
  hasError = false,
  title = "Pilih atau seret dokumen preview ke sini",
  subtitle = "Khusus format PDF — maksimum 25 MB",
  className,
}: PdfPreviewDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        onDragStateChange(true);
      }}
      onDragLeave={() => onDragStateChange(false)}
      onDrop={(e) => {
        e.preventDefault();
        onDragStateChange(false);
        void onSelectFiles(e.dataTransfer.files);
      }}
      onClick={() => {
        if (!uploading) inputRef.current?.click();
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !uploading) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={cn(
        "flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-dashed px-5 py-4 transition-colors",
        hasError
          ? "border-destructive bg-destructive/5"
          : isDragging
            ? "border-primary bg-muted/60"
            : "border-border bg-muted/30 hover:border-foreground/40 hover:bg-muted/50",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
          <Upload className="size-4" aria-hidden="true" />
        </div>
        <div className="space-y-0.5 text-left">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="text-xs font-normal text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      <span className="shrink-0 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground shadow-xs">
        Pilih File
      </span>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={(e) => {
          void onSelectFiles(e.target.files);
          e.target.value = "";
        }}
        className="hidden"
      />
    </div>
  );
}
