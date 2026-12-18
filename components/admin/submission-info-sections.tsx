import type { ReactNode } from "react";

import { formatRupiah } from "@/lib/format";
import type { PublishSubmission } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SubmissionInfoSectionsProps {
  submission: PublishSubmission;
  headingAs?: "h2" | "h3";
  dtClassName?: string;
  thirdBoxTitle?: string;
  thirdBoxLayout?: "grouped" | "spaced";
  children?: ReactNode;
}

export function SubmissionInfoSections({
  submission,
  headingAs = "h3",
  dtClassName = "text-xs font-medium leading-4 text-muted-foreground",
  thirdBoxTitle = "Sinopsis & Kontributor",
  thirdBoxLayout = "grouped",
  children,
}: SubmissionInfoSectionsProps) {
  const Heading = headingAs;

  return (
    <>
      <div className="rounded-lg border border-border/80 bg-muted/20 p-4">
        <Heading className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Identitas Pengajuan
        </Heading>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
          <div className="space-y-1">
            <dt className={dtClassName}>Nomor Pengajuan</dt>
            <dd className="font-mono text-sm font-medium leading-5 text-foreground">
              {submission.kode || submission.id}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className={dtClassName}>Tanggal Pengajuan</dt>
            <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
              {submission.tanggalPengajuan}
            </dd>
          </div>

          <div className="space-y-1 md:col-span-2">
            <dt className={dtClassName}>Judul Karya</dt>
            <dd className="text-sm font-medium leading-5 text-foreground">
              {submission.judulKarya}
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-lg border border-border/80 bg-muted/20 p-4">
        <Heading className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Klasifikasi &amp; Penerbitan
        </Heading>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <div className="space-y-1">
            <dt className={dtClassName}>Kategori</dt>
            <dd className="text-sm font-medium leading-5 text-foreground">
              {submission.kategori}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className={dtClassName}>Usulan Harga Pengajuan</dt>
            <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
              {submission.harga ? formatRupiah(submission.harga) : "—"}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className={dtClassName}>ISBN</dt>
            <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
              {submission.isbn || "—"}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className={dtClassName}>Tahun Terbit</dt>
            <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
              {submission.tahunTerbit || "—"}
            </dd>
          </div>
        </dl>
      </div>

      {thirdBoxLayout === "spaced" ? (
        <div className="space-y-4 rounded-lg border border-border/80 bg-muted/20 p-4">
          <Heading className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {thirdBoxTitle}
          </Heading>
          <div className="space-y-1">
            <span className={cn("block", dtClassName)}>Deskripsi Karya</span>
            <p className="text-sm font-normal leading-6 text-foreground">
              {submission.deskripsi || "—"}
            </p>
          </div>
          {children}
        </div>
      ) : (
        <div className="rounded-lg border border-border/80 bg-muted/20 p-4">
          <Heading className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {thirdBoxTitle}
          </Heading>
          <div className="space-y-4">
            <div className="space-y-1">
              <span className={cn("block", dtClassName)}>Deskripsi Karya</span>
              <p className="text-sm font-normal leading-6 text-foreground">
                {submission.deskripsi || "—"}
              </p>
            </div>
            {children}
          </div>
        </div>
      )}
    </>
  );
}
