"use client";

import { use, useState } from "react";
import Link from "next/link";
import { Download, ExternalLink, Eye, FileText } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyStateCard } from "@/components/ui/empty-state-card";
import { SectionCard } from "@/components/ui/section-card";
import { formatRupiah } from "@/lib/format";
import type { SubmissionAsset } from "@/lib/types";
import { useAdminStore } from "@/stores/admin-store";

interface PageProps {
  params: Promise<{ code?: string; id?: string }>;
}

const IMAGE_ASSET_TYPES = new Set(["JPG", "JPEG", "PNG", "WEBP"]);

function isPreviewableAsset(file: SubmissionAsset): boolean {
  const hasUrl = Boolean(file.url && /^https?:\/\//i.test(file.url));
  const upperType = file.tipe.toUpperCase();
  return hasUrl && (upperType === "PDF" || IMAGE_ASSET_TYPES.has(upperType));
}

export default function PengajuanDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const submissionCode = decodeURIComponent((resolvedParams.code ?? resolvedParams.id) || "");

  const submission = useAdminStore((state) =>
    state.submissions.find((item) => item.kode === submissionCode || item.id === submissionCode)
  );
  const [previewAsset, setPreviewAsset] = useState<SubmissionAsset | null>(null);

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

  const allAssets = submission.aset ?? [];
  const previewAssets = allAssets.filter((item) => Boolean(item.isPreview));
  const attachmentAssets = allAssets.filter((item) => !item.isPreview);
  const authorList = submission.daftarPenulis?.length
    ? submission.daftarPenulis
    : submission.penulis
      ? [submission.penulis]
      : [];

  const handleDownloadAsset = async (file: SubmissionAsset) => {
    if (!file.url) return;
    try {
      const response = await fetch(file.url);
      if (!response.ok) throw new Error("download failed");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = file.nama || "berkas";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      const anchor = document.createElement("a");
      anchor.href = file.url || "#";
      anchor.download = file.nama || "berkas";
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Detail Pengajuan"
        description="Tinjau informasi karya dan dokumen pratinjau sebelum memublikasikan produk ke katalog."
        backHref="/admin/submissions"
        backLabel="Kembali ke Daftar Pengajuan"
        actions={
          <Link
            href={`/admin/products/new?submission=${encodeURIComponent(submission.kode || submission.id)}`}
            className={buttonVariants({ variant: "default" })}
          >
            Buat Produk
          </Link>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {/* Section 1: Informasi Karya (Dikelompokkan) */}
          <SectionCard
            title="Informasi Karya"
            description="Informasi yang diterima dari formulir pengajuan publik."
            contentClassName="space-y-5"
          >
            {/* Kelompok 1: Identitas Pengajuan */}
            <div className="rounded-lg border border-border/80 bg-muted/20 p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Identitas Pengajuan
              </h3>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                <div className="space-y-1">
                  <dt className="text-xs font-medium leading-4 text-muted-foreground">
                    Nomor Pengajuan
                  </dt>
                  <dd className="font-mono text-sm font-medium leading-5 text-foreground">
                    {submission.kode || submission.id}
                  </dd>
                </div>

                <div className="space-y-1">
                  <dt className="text-xs font-medium leading-4 text-muted-foreground">
                    Tanggal Pengajuan
                  </dt>
                  <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
                    {submission.tanggalPengajuan}
                  </dd>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <dt className="text-xs font-medium leading-4 text-muted-foreground">
                    Judul Karya
                  </dt>
                  <dd className="text-sm font-medium leading-5 text-foreground">
                    {submission.judulKarya}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Kelompok 2: Klasifikasi & Penerbitan */}
            <div className="rounded-lg border border-border/80 bg-muted/20 p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Klasifikasi &amp; Penerbitan
              </h3>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <dt className="text-xs font-medium leading-4 text-muted-foreground">
                    Kategori
                  </dt>
                  <dd className="text-sm font-medium leading-5 text-foreground">
                    {submission.kategori}
                  </dd>
                </div>

                <div className="space-y-1">
                  <dt className="text-xs font-medium leading-4 text-muted-foreground">
                    Usulan Harga Pengajuan
                  </dt>
                  <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
                    {submission.harga ? formatRupiah(submission.harga) : "—"}
                  </dd>
                </div>

                <div className="space-y-1">
                  <dt className="text-xs font-medium leading-4 text-muted-foreground">
                    ISBN
                  </dt>
                  <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
                    {submission.isbn || "—"}
                  </dd>
                </div>

                <div className="space-y-1">
                  <dt className="text-xs font-medium leading-4 text-muted-foreground">
                    Tahun Terbit
                  </dt>
                  <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
                    {submission.tahunTerbit || "—"}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Kelompok 3: Sinopsis & Kontributor */}
            <div className="rounded-lg border border-border/80 bg-muted/20 p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Sinopsis &amp; Kontributor
              </h3>
              <div className="space-y-4">
                <div className="space-y-1">
                  <span className="block text-xs font-medium leading-4 text-muted-foreground">
                    Deskripsi Karya
                  </span>
                  <p className="text-sm font-normal leading-6 text-foreground">
                    {submission.deskripsi || "—"}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-border/70 pt-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <span className="block text-xs font-medium leading-4 text-muted-foreground">
                      Daftar Penulis
                    </span>
                    {authorList.length > 0 ? (
                      <ul className="space-y-1.5">
                        {authorList.map((author) => (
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
                      <p className="text-sm font-medium leading-5 text-muted-foreground">—</p>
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
                      <p className="text-sm font-medium leading-5 text-muted-foreground">—</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Section 2: Dokumen Preview Publik */}
          <SectionCard
            title="Dokumen Preview"
            description="Dokumen pratinjau buku yang akan ditampilkan kepada pembaca publik agar mendapat gambaran sebelum membeli."
            className="h-fit"
          >
            {previewAssets.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted/30 px-5 py-6 text-center">
                <p className="text-sm font-medium text-foreground">
                  Belum ada dokumen preview yang dilampirkan.
                </p>
                <p className="mt-1 text-xs font-normal text-muted-foreground">
                  Berkas dari input Dokumen Preview pada formulir pengajuan publik akan ditampilkan di bagian ini.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {previewAssets.map((file, idx) => {
                  const hasUrl = Boolean(file.url && /^https?:\/\//i.test(file.url));
                  const upperType = file.tipe.toUpperCase();
                  const isImage = IMAGE_ASSET_TYPES.has(upperType);

                  return (
                    <div
                      key={`${file.nama}-${idx}`}
                      className="overflow-hidden rounded-lg border border-border bg-muted/20"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-card px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                            <FileText className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium leading-5 text-foreground">
                              {file.nama}
                            </p>
                            <p className="text-xs font-normal leading-4 text-muted-foreground">
                              {file.tipe} · {file.ukuran}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {isPreviewableAsset(file) && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => setPreviewAsset(file)}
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
                              onClick={() => void handleDownloadAsset(file)}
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
                      </div>

                      {hasUrl && isImage && (
                        <div className="flex items-center justify-center border-t border-border p-4">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={file.url}
                            alt={file.nama}
                            className="h-auto max-h-[380px] w-auto max-w-full rounded-md border border-border bg-background object-contain"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Sidebar Section: Lampiran Naskah & Berkas Lainnya */}
        <SectionCard
          title="Lampiran Naskah & Berkas Lainnya"
          description={`${attachmentAssets.length} berkas pendukung dilampirkan pada pengajuan.`}
          className="h-fit"
        >
          <div className="space-y-3">
            {attachmentAssets.length === 0 ? (
              <p className="py-6 text-center text-sm font-medium text-muted-foreground">
                Tidak ada berkas pendukung lainnya.
              </p>
            ) : (
              attachmentAssets.map((file, idx) => {
                const hasUrl = Boolean(file.url && /^https?:\/\//i.test(file.url));

                return (
                  <div
                    key={`${file.nama}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                        <FileText className="size-4" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-sm font-medium leading-5 text-foreground">
                          {file.nama}
                        </p>
                        <p className="text-xs font-normal leading-4 text-muted-foreground">
                          {file.tipe} · {file.ukuran}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center">
                      {hasUrl ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleDownloadAsset(file)}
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
                  </div>
                );
              })
            )}
          </div>
        </SectionCard>
      </div>

      <Dialog
        open={Boolean(previewAsset)}
        onOpenChange={(open) => {
          if (!open) setPreviewAsset(null);
        }}
      >
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              <span>{previewAsset?.nama}</span>
              {previewAsset?.isPreview && (
                <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                  Dokumen Preview
                </span>
              )}
            </DialogTitle>
            <DialogDescription className="flex items-center justify-between gap-2 text-xs">
              <span>
                {previewAsset?.tipe} · {previewAsset?.ukuran}
              </span>
              {previewAsset?.url && (
                <a
                  href={previewAsset.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Buka di tab baru <ExternalLink className="size-3" />
                </a>
              )}
            </DialogDescription>
          </DialogHeader>

          {previewAsset?.url && (
            <div className="overflow-hidden rounded-lg border border-border bg-muted/40">
              {IMAGE_ASSET_TYPES.has(previewAsset.tipe.toUpperCase()) ? (
                <div className="flex max-h-[70vh] items-center justify-center p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewAsset.url}
                    alt={previewAsset.nama}
                    className="max-h-[65vh] w-auto rounded object-contain"
                  />
                </div>
              ) : (
                <iframe
                  src={previewAsset.url}
                  title={`Preview ${previewAsset.nama}`}
                  className="h-[70vh] w-full bg-background"
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
