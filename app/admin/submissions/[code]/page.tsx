"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ExternalLink, Eye, FileText } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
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
            className="inline-flex h-9 items-center justify-center rounded-md bg-blue-600 px-5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
          >
            Buat Produk
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {/* Section 1: Informasi Karya */}
          <SectionCard
            title="Informasi Karya"
            description="Informasi yang diterima dari formulir pengajuan publik."
          >
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Nomor Pengajuan
                </span>
                <p className="text-sm font-medium leading-5 text-slate-900">
                  {submission.kode || submission.id}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Tanggal Pengajuan
                </span>
                <p className="text-sm font-medium leading-5 tabular-nums text-slate-900">
                  {submission.tanggalPengajuan}
                </p>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Judul Karya
                </span>
                <p className="text-sm font-medium leading-5 text-slate-900">
                  {submission.judulKarya}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Kategori
                </span>
                <p className="text-sm font-medium leading-5 text-slate-900">
                  {submission.kategori}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Usulan Harga Pengajuan
                </span>
                <p className="text-sm font-medium leading-5 tabular-nums text-slate-900">
                  {submission.harga ? formatRupiah(submission.harga) : "—"}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  ISBN
                </span>
                <p className="text-sm font-medium leading-5 tabular-nums text-slate-900">
                  {submission.isbn || "—"}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Tahun Terbit
                </span>
                <p className="text-sm font-medium leading-5 tabular-nums text-slate-900">
                  {submission.tahunTerbit || "—"}
                </p>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Deskripsi Karya
                </span>
                <p className="text-sm font-medium leading-6 text-slate-900">
                  {submission.deskripsi || "—"}
                </p>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Daftar Penulis
                </span>
                {authorList.length > 0 ? (
                  <ul className="space-y-1.5">
                    {authorList.map((author) => (
                      <li
                        key={author}
                        className="flex items-center gap-2 text-sm font-medium leading-5 text-slate-900"
                      >
                        <span className="size-1.5 shrink-0 rounded-full bg-blue-600" />
                        <span>{author}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm font-medium leading-5 text-slate-500">—</p>
                )}
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Kata Kunci
                </span>
                {(submission.kataKunci || []).length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {submission.kataKunci?.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm font-medium leading-5 text-slate-500">—</p>
                )}
              </div>
            </div>
          </SectionCard>

          {/* Section 2: Dokumen Preview Publik */}
          <SectionCard
            title="Dokumen Preview"
            description="Dokumen pratinjau buku yang akan ditampilkan kepada pembaca publik agar mendapat gambaran sebelum membeli."
          >
            {previewAssets.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-5 py-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Belum ada dokumen preview yang dilampirkan.
                </p>
                <p className="mt-1 text-xs font-normal text-slate-600">
                  Berkas dari input Dokumen Preview pada formulir pengajuan publik akan ditampilkan di bagian ini.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {previewAssets.map((file, idx) => {
                  const hasUrl = Boolean(file.url && /^https?:\/\//i.test(file.url));
                  const upperType = file.tipe.toUpperCase();
                  const isImage = IMAGE_ASSET_TYPES.has(upperType);
                  const isPdf = upperType === "PDF";

                  return (
                    <div
                      key={`${file.nama}-${idx}`}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                            <FileText className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium leading-5 text-slate-900">
                              {file.nama}
                            </p>
                            <p className="text-xs font-normal leading-4 text-slate-600">
                              {file.tipe} · {file.ukuran}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {isPreviewableAsset(file) && (
                            <button
                              type="button"
                              onClick={() => setPreviewAsset(file)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                            >
                              <Eye className="size-3.5" />
                              Perbesar
                            </button>
                          )}
                          {hasUrl ? (
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-blue-700 transition-colors hover:bg-slate-50"
                            >
                              Buka <ExternalLink className="size-3.5" />
                            </a>
                          ) : (
                            <span className="text-xs font-medium text-slate-500">
                              Belum tersedia
                            </span>
                          )}
                        </div>
                      </div>

                      {hasUrl && isImage && (
                        <div className="flex max-h-[420px] items-center justify-center p-4">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={file.url}
                            alt={file.nama}
                            className="max-h-[380px] w-auto rounded-md border border-slate-200 bg-white object-contain"
                          />
                        </div>
                      )}

                      {hasUrl && isPdf && (
                        <iframe
                          src={file.url}
                          title={`Preview ${file.nama}`}
                          className="h-[460px] w-full bg-white"
                        />
                      )}

                      {hasUrl && !isImage && !isPdf && (
                        <div className="px-4 py-6 text-center text-xs font-normal text-slate-600">
                          Pratinjau langsung tidak tersedia untuk format {file.tipe}. Gunakan tombol Buka untuk melihat berkas.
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
              <p className="py-6 text-center text-sm font-medium text-slate-500">
                Tidak ada berkas pendukung lainnya.
              </p>
            ) : (
              attachmentAssets.map((file, idx) => {
                const hasUrl = Boolean(file.url && /^https?:\/\//i.test(file.url));
                const canInlinePreview = isPreviewableAsset(file);

                return (
                  <div
                    key={`${file.nama}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                        <FileText className="size-4" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-sm font-medium leading-5 text-slate-900">
                          {file.nama}
                        </p>
                        <p className="text-xs font-normal leading-4 text-slate-600">
                          {file.tipe} · {file.ukuran}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {canInlinePreview && (
                        <button
                          type="button"
                          onClick={() => setPreviewAsset(file)}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <Eye className="size-3.5" />
                          Preview
                        </button>
                      )}
                      {hasUrl ? (
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-blue-700 hover:underline"
                        >
                          Buka
                        </a>
                      ) : (
                        <span className="text-xs font-medium text-slate-500">Belum tersedia</span>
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
            <DialogTitle className="flex items-center gap-2 text-base font-medium text-slate-900">
              <span>{previewAsset?.nama}</span>
              {previewAsset?.isPreview && (
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                  Dokumen Preview
                </span>
              )}
            </DialogTitle>
            <DialogDescription className="flex items-center justify-between gap-2 text-xs font-normal text-slate-600">
              <span>
                {previewAsset?.tipe} · {previewAsset?.ukuran}
              </span>
              {previewAsset?.url && (
                <a
                  href={previewAsset.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
                >
                  Buka di tab baru <ExternalLink className="size-3" />
                </a>
              )}
            </DialogDescription>
          </DialogHeader>

          {previewAsset?.url && (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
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
                  className="h-[70vh] w-full bg-white"
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
