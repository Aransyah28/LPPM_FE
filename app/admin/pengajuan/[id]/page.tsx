"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

import { StatusBadge } from "@/components/admin/status-badge";
import { EmptyStateCard } from "@/components/ui/empty-state-card";
import { SectionCard } from "@/components/ui/section-card";
import { formatRupiah } from "@/lib/format";
import { useAdminStore } from "@/stores/admin-store";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function PengajuanDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const submissionId = decodeURIComponent(resolvedParams.id);

  const submission = useAdminStore((state) =>
    state.submissions.find((item) => item.id === submissionId)
  );

  if (!submission) {
    return (
      <div className="space-y-6">
        <Link
          href="/admin/pengajuan"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Daftar
        </Link>
        <EmptyStateCard
          icon={FileText}
          title="Pengajuan tidak ditemukan"
          description={`Data pengajuan dengan ID "${submissionId}" tidak ditemukan atau sudah dihapus.`}
          ctaLabel="Kembali ke Pengajuan"
          ctaHref="/admin/pengajuan"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/pengajuan"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="size-3.5" />
            Kembali ke Daftar
          </Link>
          <StatusBadge status={submission.status} domain="submission" />
        </div>

        <Link
          href={`/admin/produk/buat?fromSubmission=${submission.id}`}
          className="inline-flex h-9 items-center justify-center rounded-md bg-blue-600 px-5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
        >
          Buat Produk
        </Link>
      </div>

      {/* Main 2-Column Grid for Tablet & Desktop */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <SectionCard
          title="Informasi Karya"
          description="Informasi yang diterima dari formulir pengajuan."
        >
          <div className="grid grid-cols-1 gap-6 text-xs md:grid-cols-2">
            <div className="space-y-1">
              <span className="font-medium text-slate-600">Nomor Pengajuan</span>
              <p className="text-sm font-medium text-slate-900">
                {submission.kode || submission.id}
              </p>
            </div>

            <div className="space-y-1">
              <span className="font-medium text-slate-600">Tanggal Pengajuan</span>
              <p className="text-sm font-medium tabular-nums text-slate-900">
                {submission.tanggalPengajuan}
              </p>
            </div>

            <div className="space-y-1">
              <span className="font-medium text-slate-600">Kategori</span>
              <p className="text-sm font-medium text-slate-900">{submission.kategori}</p>
            </div>

            <div className="space-y-1">
              <span className="font-medium text-slate-600">ISBN</span>
              <p className="text-sm font-medium tabular-nums text-slate-900">
                {submission.isbn || "—"}
              </p>
            </div>

            <div className="space-y-1">
              <span className="font-medium text-slate-600">Tahun Terbit</span>
              <p className="text-sm font-medium tabular-nums text-slate-900">
                {submission.tahunTerbit || "—"}
              </p>
            </div>

            <div className="space-y-1">
              <span className="font-medium text-slate-600">Harga</span>
              <p className="text-sm font-medium tabular-nums text-slate-900">
                {submission.harga ? formatRupiah(submission.harga) : "—"}
              </p>
            </div>

            <div className="space-y-1 md:col-span-2">
              <span className="font-medium text-slate-600">Judul Karya</span>
              <p className="text-sm font-medium leading-snug text-slate-900">
                {submission.judulKarya}
              </p>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <span className="font-medium text-slate-600">Deskripsi Karya</span>
              <p className="text-sm leading-6 text-slate-700">
                {submission.deskripsi || "—"}
              </p>
            </div>

            <div className="space-y-2 md:col-span-2">
              <span className="font-medium text-slate-600">Kata Kunci</span>
              <div className="flex flex-wrap gap-2">
                {(submission.kataKunci || []).length > 0 ? (
                  submission.kataKunci?.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                    >
                      {tag}
                    </span>
                  ))
                ) : (
                  <span className="text-xs italic text-slate-600">Tidak ada kata kunci</span>
                )}
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <span className="font-medium text-slate-600">Daftar Penulis</span>
              <ul className="space-y-1.5 pl-1">
                {(submission.daftarPenulis || [submission.penulis || "Penulis"]).map((author) => (
                  <li
                    key={author}
                    className="flex items-center gap-2 text-xs font-medium text-slate-800"
                  >
                    <span className="size-1.5 shrink-0 rounded-full bg-blue-600" />
                    <span>{author}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Aset yang Dikirim"
          description={`${submission.aset?.length ?? 0} berkas dilampirkan pada pengajuan.`}
          className="h-fit"
        >
          <div className="space-y-3">
            {(submission.aset ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-600">
                Tidak ada berkas yang dilampirkan.
              </p>
            ) : (
              (submission.aset ?? []).map((file, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                      <FileText className="size-4" />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <p className="truncate text-xs font-medium text-slate-900">
                        {file.nama}
                      </p>
                      <p className="text-xs text-slate-600">
                        {file.tipe} · {file.ukuran}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {file.url && /^https?:\/\//i.test(file.url) ? (
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-blue-700 hover:underline"
                      >
                        Buka
                      </a>
                    ) : (
                      <span className="text-xs text-slate-600">Belum tersedia</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
