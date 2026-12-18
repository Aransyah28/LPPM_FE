"use client";

import { ExternalLink } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const DEFAULT_IMAGE_TYPES = ["JPG", "JPEG", "PNG", "WEBP"];

export interface PreviewDocumentAsset {
  nama: string;
  tipe: string;
  ukuran: string;
  url?: string;
}

interface DocumentPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: PreviewDocumentAsset | null | undefined;
  showPreviewBadge?: boolean;
  isImage?: boolean;
  linkClassName?: string;
}

export function DocumentPreviewDialog({
  open,
  onOpenChange,
  document,
  showPreviewBadge = true,
  isImage,
  linkClassName,
}: DocumentPreviewDialogProps) {
  const resolvedIsImage =
    isImage ??
    (document ? DEFAULT_IMAGE_TYPES.includes(document.tipe.toUpperCase()) : false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <span>{document?.nama}</span>
            {showPreviewBadge && (
              <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                Dokumen Preview
              </span>
            )}
          </DialogTitle>
          <DialogDescription className="flex items-center justify-between gap-2 text-xs">
            <span>
              {document?.tipe} · {document?.ukuran}
            </span>
            {document?.url && (
              <a
                href={document.url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "inline-flex items-center gap-1 font-medium text-foreground hover:underline",
                  linkClassName,
                )}
              >
                Buka di tab baru <ExternalLink className="size-3" />
              </a>
            )}
          </DialogDescription>
        </DialogHeader>

        {document?.url && (
          <div className="overflow-hidden rounded-lg border border-border bg-muted/40">
            {resolvedIsImage ? (
              <div className="flex max-h-[70vh] items-center justify-center p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={document.url}
                  alt={document.nama}
                  className="max-h-[65vh] w-auto rounded object-contain"
                />
              </div>
            ) : (
              <iframe
                src={document.url}
                title={`Preview ${document.nama}`}
                className="h-[70vh] w-full bg-background"
              />
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
