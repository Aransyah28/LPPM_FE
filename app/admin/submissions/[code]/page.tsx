"use client";

import { use } from "react";
import Link from "next/link";
import { Download, Eye, FileText } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DocumentPreviewDialog } from "@/components/admin/document-preview-dialog";
import { FileAssetRow } from "@/components/admin/file-asset-row";
import { SubmissionInfoSections } from "@/components/admin/submission-info-sections";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyStateCard } from "@/components/ui/empty-state-card";
import { SectionCard } from "@/components/ui/section-card";
import { useAdminSubmissionDetail } from "@/hooks/admin/use-admin-submissions";
import {
  hasSubmissionAssetUrl,
  isImageSubmissionAsset,
  isPreviewableSubmissionAsset,
} from "@/lib/admin/submissions";

interface PageProps {
  params: Promise<{ code?: string; id?: string }>;
}

export default function PengajuanDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const submissionCode = decodeURIComponent(
    (resolvedParams.code ?? resolvedParams.id) || "",
  );

  const vm = useAdminSubmissionDetail(submissionCode);
  const submission = vm.submission;

  if (!submission) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Detail Pengajuan"
          backHref="/admin/submissions"
          backLabel="Kembali ke Daftar Pengajuan"
        />
        <EmptyStateCard
          icon={FileText}
          title="Pengajuan tidak ditemukan"
          description={`Data pengajuan dengan kode "${submissionCode}" tidak ditemukan atau sudah dihapus.`}
          ctaLabel="Kembali ke Pengajuan"
          ctaHref="/admin/submissions"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Detail Pengajuan"
        description="Tinjau informasi karya dan dokumen pratinjau sebelum memublikasikan produk ke katalog."
        backHref="/admin/submissions"
        backLabel="Kembali ke Daftar Pengajuan"
        actions={
          <Link
            href={`/admin/products/new?submission=${encodeURIComponent(
              submission.kode || submission.id,
            )}`}
            className={buttonVariants({ variant: "default" })}
          >
            Buat Produk
          </Link>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <SectionCard
            title="Informasi Karya"
            description="Informasi yang diterima dari formulir pengajuan publik."
            contentClassName="space-y-5"
          >
            <SubmissionInfoSections
              submission={submission}
              headingAs="h3"
              dtClassName="text-xs font-medium leading-4 text-muted-foreground"
              thirdBoxTitle="Sinopsis & Kontributor"
            >
              <div className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-border/70 pt-4 md:grid-cols-2">
                <div className="space-y-2">
                  <span className="block text-xs font-medium leading-4 text-muted-foreground">
                    Daftar Penulis
                  </span>
                  {vm.authorList.length > 0 ? (
                    <ul className="space-y-1.5">
                      {vm.authorList.map((author) => (
                        <li
                          key={author}
                          className="flex items-center gap-2 text-sm font-medium leading-5 text-foreground"
                        >
                          <span className="size-1.5 shrink-0 rounded-full bg-foreground/60" />
                          <span>{author}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm font-medium leading-5 text-muted-foreground">
                      —
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium leading-4 text-muted-foreground">
                    Kata Kunci
                  </span>
                  {(submission.kataKunci || []).length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {submission.kataKunci?.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm font-medium leading-5 text-muted-foreground">
                      —
                    </p>
                  )}
                </div>
              </div>
            </SubmissionInfoSections>
          </SectionCard>

          <SectionCard
            title="Dokumen Preview"
            description="Dokumen pratinjau buku yang akan ditampilkan kepada pembaca publik agar mendapat gambaran sebelum membeli."
            className="h-fit"
          >
            {vm.previewAssets.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted/30 px-5 py-6 text-center">
                <p className="text-sm font-medium text-foreground">
                  Belum ada dokumen preview yang dilampirkan.
                </p>
                <p className="mt-1 text-xs font-normal text-muted-foreground">
                  Berkas dari input Dokumen Preview pada formulir pengajuan
                  publik akan ditampilkan di bagian ini.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {vm.previewAssets.map((file, idx) => {
                  const hasUrl = hasSubmissionAssetUrl(file);
                  const isImage = isImageSubmissionAsset(file);

                  return (
                    <FileAssetRow
                      key={`${file.nama}-${idx}`}
                      title={file.nama}
                      meta={`${file.tipe} · ${file.ukuran}`}
                      containerClassName="overflow-hidden bg-muted/20"
                      headerClassName="flex-wrap bg-card px-4 py-3"
                      titleLeadingClassName="leading-5"
                      metaClassName="leading-4"
                      actions={
                        <div className="flex shrink-0 items-center gap-2">
                          {isPreviewableSubmissionAsset(file) && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => vm.setPreviewAsset(file)}
                            >
                              <Eye className="size-3.5" />
                              Preview
                            </Button>
                          )}
                          {hasUrl ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => void vm.handleDownloadAsset(file)}
                            >
                              <Download className="size-3.5" />
                              Unduh
                            </Button>
                          ) : (
                            <span className="text-xs font-medium text-muted-foreground">
                              Belum tersedia
                            </span>
                          )}
                        </div>
                      }
                      inlinePreviewUrl={hasUrl && isImage ? file.url : undefined}
                      inlinePreviewAlt={file.nama}
                      inlinePreviewMaxHeightClassName="max-h-[380px]"
                    />
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        <SectionCard
          title="Gambar Produk"
          description={`${vm.attachmentAssets.length} gambar produk dilampirkan pada pengajuan.`}
          className="h-fit"
        >
          <div className="space-y-3">
            {vm.attachmentAssets.length === 0 ? (
              <p className="py-6 text-center text-sm font-medium text-muted-foreground">
                Tidak ada gambar produk.
              </p>
            ) : (
              vm.attachmentAssets.map((file, idx) => {
                const hasUrl = hasSubmissionAssetUrl(file);

                return (
                  <FileAssetRow
                    key={`${file.nama}-${idx}`}
                    title={file.nama}
                    meta={`${file.tipe} · ${file.ukuran}`}
                    containerClassName="bg-muted/30 p-3"
                    textWrapperClassName="space-y-0.5"
                    titleLeadingClassName="leading-5"
                    metaClassName="leading-4"
                    actions={
                      <div className="flex shrink-0 items-center">
                        {hasUrl ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void vm.handleDownloadAsset(file)}
                          >
                            <Download className="size-3.5" />
                            Unduh
                          </Button>
                        ) : (
                          <span className="text-xs font-medium text-muted-foreground">
                            Belum tersedia
                          </span>
                        )}
                      </div>
                    }
                  />
                );
              })
            )}
          </div>
        </SectionCard>
      </div>

      <DocumentPreviewDialog
        open={Boolean(vm.previewAsset)}
        onOpenChange={(open) => {
          if (!open) vm.setPreviewAsset(null);
        }}
        document={vm.previewAsset}
        showPreviewBadge={Boolean(vm.previewAsset?.isPreview)}
        isImage={
          vm.previewAsset ? isImageSubmissionAsset(vm.previewAsset) : false
        }
        linkClassName="underline-offset-4"
      />
    </div>
  );
}
