"use client";

import { useRef } from "react";
import { Download, Eye, Upload, X } from "lucide-react";

import {
  FileAssetRow,
  PdfPreviewDropzone,
} from "@/components/admin/file-asset-row";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/section-card";
import {
  IMAGE_PREVIEW_TYPES,
  PREVIEWABLE_DOCUMENT_TYPES,
} from "@/lib/admin/product-form";
import type { Book } from "@/lib/types";

interface ProductImagesSectionProps {
  mode: "create" | "edit";
  uploading: boolean;
  isDragging: boolean;
  setIsDragging: (dragging: boolean) => void;
  hasError: boolean;
  gambarList: string[];
  primaryCoverIndex: number;
  setPrimaryCoverIndex: (index: number) => void;
  onUploadFiles: (files: FileList | null) => Promise<void>;
  onRemoveImage: (index: number) => void;
}

export function ProductImagesSection({
  mode,
  uploading,
  isDragging,
  setIsDragging,
  hasError,
  gambarList,
  primaryCoverIndex,
  setPrimaryCoverIndex,
  onUploadFiles,
  onRemoveImage,
}: ProductImagesSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <SectionCard
      title={
        <>
          Gambar Produk <span className="text-destructive">*</span>
        </>
      }
      description={
        mode === "create"
          ? "Unggah minimal satu gambar untuk pratinjau produk di katalog."
          : "Kelola gambar dan pilih sampul utama produk (minimal 1 gambar)."
      }
      headerAction={
        <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium tabular-nums text-foreground">
          {gambarList.length} gambar
        </span>
      }
      contentClassName="space-y-4"
    >
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void onUploadFiles(e.dataTransfer.files);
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
        className={`flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center transition-colors ${
          hasError
            ? "border-destructive bg-destructive/5"
            : isDragging
              ? "border-primary bg-muted/60"
              : "border-border bg-muted/30 hover:border-foreground/40 hover:bg-muted/50"
        }`}
      >
        <Upload className="mb-2 size-5 text-muted-foreground" aria-hidden="true" />
        <span className="text-sm font-medium text-foreground">
          {uploading
            ? "Mengunggah gambar ke Supabase Storage..."
            : mode === "create"
              ? "Pilih atau Seret Beberapa Gambar"
              : "Tambah atau Seret Beberapa Gambar"}
        </span>
        <p className="mt-1 text-xs text-muted-foreground">
          JPG, PNG, atau WEBP — maksimum 5 MB per gambar (disimpan ke Supabase
          Storage)
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp"
          onChange={(e) => {
            void onUploadFiles(e.target.files);
            e.target.value = "";
          }}
          className="hidden"
        />
      </div>

      {hasError && gambarList.length === 0 && (
        <p className="text-xs font-medium text-destructive">
          Minimal satu gambar produk wajib diunggah.
        </p>
      )}

      {gambarList.length > 0 && (
        <div className="grid grid-cols-2 gap-4 pt-2 lg:grid-cols-4">
          {gambarList.map((src, i) => (
            <div
              key={`${src}-${i}`}
              className="group relative flex flex-col space-y-2 rounded-lg border border-border bg-muted/30 p-2.5"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded border border-border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="Preview" className="h-full w-full object-cover" />
                {primaryCoverIndex === i && (
                  <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground shadow-xs">
                    Sampul Utama
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveImage(i);
                  }}
                  className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-md bg-black/65 text-white opacity-0 transition-opacity hover:bg-destructive group-hover:opacity-100"
                  aria-label="Hapus gambar"
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <span className="truncate font-medium text-foreground">
                  {i === 0 ? "Sampul utama.jpg" : `Pratinjau-${i + 1}.jpg`}
                </span>
                {primaryCoverIndex !== i && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setPrimaryCoverIndex(i)}
                  >
                    Jadikan Utama
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

interface ProductPreviewSectionProps {
  uploading: boolean;
  isDragging: boolean;
  setIsDragging: (dragging: boolean) => void;
  hasError: boolean;
  previewDokumen: Book["previewDokumen"];
  onUpload: (files: FileList | null) => Promise<void>;
  onDownload: () => Promise<void>;
  onOpenModal: () => void;
  onRemoveDocument: () => void;
}

export function ProductPreviewSection({
  uploading,
  isDragging,
  setIsDragging,
  hasError,
  previewDokumen,
  onUpload,
  onDownload,
  onOpenModal,
  onRemoveDocument,
}: ProductPreviewSectionProps) {
  return (
    <SectionCard
      title={
        <>
          Dokumen Preview <span className="text-destructive">*</span>
        </>
      }
      description="Unggah 1 berkas PDF pratinjau buku (contoh halaman, daftar isi, atau cuplikan isi) yang akan ditampilkan ke pembeli publik."
      contentClassName="space-y-4"
    >
      {previewDokumen ? (
        <FileAssetRow
          title={previewDokumen.nama}
          meta={`${previewDokumen.tipe} · ${previewDokumen.ukuran}`}
          containerClassName="overflow-hidden bg-muted/20"
          headerClassName="flex-wrap bg-card px-4 py-3"
          titleLeadingClassName="leading-5"
          metaClassName="leading-4"
          actions={
            <div className="flex shrink-0 items-center gap-2">
              {PREVIEWABLE_DOCUMENT_TYPES.has(
                previewDokumen.tipe.toUpperCase(),
              ) && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onOpenModal}
                >
                  <Eye className="size-3.5" />
                  Preview
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void onDownload()}
              >
                <Download className="size-3.5" />
                Unduh
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={onRemoveDocument}
              >
                <X className="size-3.5" />
                Hapus
              </Button>
            </div>
          }
          inlinePreviewUrl={
            IMAGE_PREVIEW_TYPES.has(previewDokumen.tipe.toUpperCase())
              ? previewDokumen.url
              : undefined
          }
          inlinePreviewAlt={previewDokumen.nama}
          inlinePreviewMaxHeightClassName="max-h-[340px]"
        />
      ) : (
        <PdfPreviewDropzone
          uploading={uploading}
          isDragging={isDragging}
          onDragStateChange={setIsDragging}
          onSelectFiles={onUpload}
          hasError={hasError}
          title={
            uploading
              ? "Mengunggah dokumen preview ke Supabase Storage..."
              : "Pilih atau seret dokumen preview ke sini"
          }
          subtitle="Khusus format PDF — maksimum 25 MB"
          className="min-h-[112px]"
        />
      )}

      {hasError && !previewDokumen && (
        <p className="text-xs font-medium text-destructive">
          Dokumen preview (PDF) wajib diunggah.
        </p>
      )}
    </SectionCard>
  );
}
