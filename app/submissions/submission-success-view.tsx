"use client";

import { CheckCircle2, ExternalLink } from "lucide-react";

import { FileAssetRow } from "@/components/admin/file-asset-row";
import { SubmissionInfoSections } from "@/components/admin/submission-info-sections";
import { Button, buttonVariants } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/section-card";
import { formatAuthors } from "@/lib/format";
import type { PublishSubmission, SubmissionAsset } from "@/lib/types";

interface SubmissionSuccessViewProps {
  record: PublishSubmission;
  onReset: () => void;
}

function renderAssetRows(assets: SubmissionAsset[]) {
  return (
    <div className="space-y-2">
      {assets.map((asset, idx) => (
        <FileAssetRow
          key={idx}
          title={asset.nama}
          meta={`${asset.tipe} · ${asset.ukuran}`}
          containerClassName="bg-card px-3.5 py-2.5"
          bodyGapClassName="gap-2.5"
          actions={
            asset.url ? (
              <a
                href={asset.url}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Buka <ExternalLink className="size-3.5" />
              </a>
            ) : undefined
          }
        />
      ))}
    </div>
  );
}

export function SubmissionSuccessView({ record, onReset }: SubmissionSuccessViewProps) {
  const submittedPreview = (record.aset ?? []).filter((asset) => Boolean(asset.isPreview));
  const submittedAttachments = (record.aset ?? []).filter((asset) => !asset.isPreview);

  return (
    <div className="min-h-screen bg-sidebar px-4 py-10 text-foreground md:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <SectionCard contentClassName="space-y-6">
          <div className="flex flex-col items-center space-y-3 py-2 text-center">
            <div className="flex size-12 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="size-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold leading-7 tracking-tight text-foreground">
                Pengajuan Publikasi Terkirim
              </h1>
              <p className="text-sm font-normal leading-5 text-muted-foreground">
                Data karya dan lampiran sudah tersimpan otomatis untuk ditinjau oleh admin LPPM.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <SubmissionInfoSections
              submission={record}
              headingAs="h2"
              dtClassName="text-xs font-medium leading-4 text-foreground"
              thirdBoxTitle="Sinopsis, Penulis & Berkas"
              thirdBoxLayout="spaced"
            >
              <div className="space-y-1 border-t border-border/70 pt-3">
                <span className="block text-xs font-medium leading-4 text-foreground">
                  Daftar Penulis
                </span>
                <p className="text-sm font-medium leading-5 text-foreground">
                  {formatAuthors(record.daftarPenulis, record.penulis)}
                </p>
              </div>

              <div className="space-y-2 border-t border-border/70 pt-3">
                <span className="block text-xs font-medium leading-4 text-foreground">
                  Dokumen Preview
                </span>
                {submittedPreview.length > 0 ? (
                  renderAssetRows(submittedPreview)
                ) : (
                  <p className="text-sm font-normal leading-5 text-muted-foreground">—</p>
                )}
              </div>

              {submittedAttachments.length > 0 && (
                <div className="space-y-2 border-t border-border/70 pt-3">
                  <span className="block text-xs font-medium leading-4 text-foreground">
                    Gambar Produk ({submittedAttachments.length})
                  </span>
                  {renderAssetRows(submittedAttachments)}
                </div>
              )}
            </SubmissionInfoSections>
          </div>

          <div className="flex justify-center pt-2">
            <Button type="button" onClick={onReset}>
              Ajukan Karya Lain
            </Button>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
