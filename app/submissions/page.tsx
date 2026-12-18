"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  Plus,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { StoreLoading } from "@/components/shop/store-loading";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionCard } from "@/components/ui/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/api";
import { fileToBase64, inferUploadMimeType } from "@/lib/file";
import { formatAuthors, formatRupiah } from "@/lib/format";
import type { PublishSubmission } from "@/lib/types";
import { adminToken } from "@/stores/admin-store";

interface PublicCategory {
  id: string;
  nama: string;
  deskripsi?: string;
}

interface QueuedFile {
  id: string;
  file: File;
}

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_TOTAL_BINARY_BYTES = 22 * 1024 * 1024;
const ACCEPTED_PREVIEW_MIME_TYPES = new Set(["application/pdf"]);
const ACCEPTED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export default function SubmissionFormPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewInputRef = useRef<HTMLInputElement | null>(null);

  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoryLoadError, setCategoryLoadError] = useState<string | null>(null);

  const [judulKarya, setJudulKarya] = useState("");
  const [kategori, setKategori] = useState("");
  const [isbn, setIsbn] = useState("");
  const [tahunTerbit, setTahunTerbit] = useState("");
  const [harga, setHarga] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [authors, setAuthors] = useState<string[]>([""]);
  const [keywordInput, setKeywordInput] = useState("");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isPreviewDragging, setIsPreviewDragging] = useState(false);

  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<PublishSubmission | null>(null);

  const applyCategoriesResult = useCallback(
    (res: Awaited<ReturnType<typeof apiRequest<PublicCategory[]>>>) => {
      setLoadingCategories(false);
      if (!res.ok || !Array.isArray(res.data)) {
        setCategoryLoadError(res.message || "Gagal memuat daftar kategori.");
        return;
      }
      setCategoryLoadError(null);
      setCategories(res.data);
    },
    [],
  );

  const handleRetryCategories = useCallback(async () => {
    setLoadingCategories(true);
    setCategoryLoadError(null);
    const res = await apiRequest<PublicCategory[]>("/categories", { method: "GET" }, null);
    applyCategoriesResult(res);
  }, [applyCategoriesResult]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    apiRequest<PublicCategory[]>(
      "/categories",
      { method: "GET", signal: controller.signal },
      null,
    ).then((res) => {
      if (!active) return;
      applyCategoriesResult(res);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [applyCategoriesResult]);

  const clearError = (field: string) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: false } : prev));
  };

  const handleAddKeyword = () => {
    const clean = keywordInput.trim();
    if (!clean) return;
    if (!keywords.includes(clean)) {
      setKeywords((prev) => [...prev, clean]);
    }
    setKeywordInput("");
  };

  const handleSelectPreviewFile = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    const file = incoming[0];
    const mimeType = inferUploadMimeType(file).toLowerCase();
    if (!ACCEPTED_PREVIEW_MIME_TYPES.has(mimeType)) {
      toast.error(`Format "${file.name}" tidak didukung. Dokumen preview wajib berformat PDF.`);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast.error(`File "${file.name}" melebihi batas 25 MB.`);
      return;
    }
    const attachmentsTotal = queuedFiles.reduce((sum, item) => sum + item.file.size, 0);
    if (attachmentsTotal + file.size > MAX_TOTAL_BINARY_BYTES) {
      toast.error("Total ukuran dokumen preview dan gambar produk melebihi batas 22 MB per pengiriman.");
      return;
    }
    setPreviewFile(file);
  };

  const handleAddFiles = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;

    const existingTotal =
      (previewFile?.size ?? 0) +
      queuedFiles.reduce((sum, item) => sum + item.file.size, 0);
    let runningTotal = existingTotal;
    const accepted: QueuedFile[] = [];

    for (const file of Array.from(incoming)) {
      const mimeType = inferUploadMimeType(file).toLowerCase();
      if (!ACCEPTED_IMAGE_MIME_TYPES.has(mimeType)) {
        toast.error(`Format "${file.name}" tidak didukung. Gambar produk harus berformat JPG, PNG, atau WEBP.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`File "${file.name}" melebihi batas 25 MB.`);
        continue;
      }
      if (runningTotal + file.size > MAX_TOTAL_BINARY_BYTES) {
        toast.error("Total ukuran dokumen preview dan gambar produk melebihi batas 22 MB per pengiriman.");
        break;
      }
      runningTotal += file.size;
      accepted.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
      });
    }

    if (accepted.length > 0) {
      setQueuedFiles((prev) => [...prev, ...accepted].slice(0, 15));
    }
  };

  const resetForm = () => {
    setJudulKarya("");
    setKategori("");
    setIsbn("");
    setTahunTerbit("");
    setHarga("");
    setDeskripsi("");
    setAuthors([""]);
    setKeywordInput("");
    setKeywords([]);
    setPreviewFile(null);
    setQueuedFiles([]);
    setErrors({});
    setSubmittedRecord(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanAuthors = authors.map((item) => item.trim()).filter(Boolean);
    const nextErrors: Record<string, boolean> = {};
    if (judulKarya.trim().length < 3) nextErrors.judulKarya = true;
    if (!kategori.trim()) nextErrors.kategori = true;
    if (!deskripsi.trim()) nextErrors.deskripsi = true;
    if (cleanAuthors.length === 0) nextErrors.authors = true;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Lengkapi seluruh field wajib dengan benar sebelum mengirim.");
      return;
    }

    setSubmitting(true);
    try {
      const encodedPreview = previewFile
        ? [
            {
              filename: previewFile.name,
              mimeType: inferUploadMimeType(previewFile),
              sizeBytes: previewFile.size,
              isPreview: true,
              contentBase64: await fileToBase64(previewFile),
            },
          ]
        : [];

      const encodedAttachments = await Promise.all(
        queuedFiles.map(async ({ file }) => ({
          filename: file.name,
          mimeType: inferUploadMimeType(file),
          sizeBytes: file.size,
          isPreview: false,
          contentBase64: await fileToBase64(file),
        })),
      );

      const encodedFiles = [...encodedPreview, ...encodedAttachments].slice(0, 15);

      const parsedPrice = harga.trim() ? Number(harga.trim()) : undefined;

      const res = await apiRequest<PublishSubmission>(
        "/submissions/public",
        {
          method: "POST",
          body: JSON.stringify({
            judulKarya: judulKarya.trim(),
            kategori: kategori.trim(),
            penulis: cleanAuthors[0],
            daftarPenulis: cleanAuthors,
            isbn: isbn.trim() || undefined,
            tahunTerbit: tahunTerbit.trim() || undefined,
            harga:
              parsedPrice !== undefined && Number.isFinite(parsedPrice) && parsedPrice >= 0
                ? Math.round(parsedPrice)
                : undefined,
            deskripsi: deskripsi.trim(),
            kataKunci: keywords,
            files: encodedFiles,
          }),
        },
        adminToken(),
      );

      if (!res.ok || !res.data) {
        toast.error(res.message || "Gagal mengirim pengajuan publikasi.");
        return;
      }

      setSubmittedRecord(res.data);
      toast.success("Pengajuan publikasi berhasil dikirim!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan saat mengunggah lampiran.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRecord) {
    const submittedPreview = (submittedRecord.aset ?? []).filter((asset) => Boolean(asset.isPreview));
    const submittedAttachments = (submittedRecord.aset ?? []).filter((asset) => !asset.isPreview);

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
              {/* Identitas Pengajuan */}
              <div className="rounded-lg border border-border/80 bg-muted/20 p-4">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Identitas Pengajuan
                </h2>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                  <div className="space-y-1">
                    <dt className="text-xs font-medium leading-4 text-foreground">
                      Nomor Pengajuan
                    </dt>
                    <dd className="font-mono text-sm font-medium leading-5 text-foreground">
                      {submittedRecord.kode || submittedRecord.id}
                    </dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-xs font-medium leading-4 text-foreground">
                      Tanggal Pengajuan
                    </dt>
                    <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
                      {submittedRecord.tanggalPengajuan}
                    </dd>
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <dt className="text-xs font-medium leading-4 text-foreground">
                      Judul Karya
                    </dt>
                    <dd className="text-sm font-medium leading-5 text-foreground">
                      {submittedRecord.judulKarya}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Klasifikasi & Penerbitan */}
              <div className="rounded-lg border border-border/80 bg-muted/20 p-4">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Klasifikasi &amp; Penerbitan
                </h2>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <dt className="text-xs font-medium leading-4 text-foreground">Kategori</dt>
                    <dd className="text-sm font-medium leading-5 text-foreground">
                      {submittedRecord.kategori}
                    </dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-xs font-medium leading-4 text-foreground">
                      Usulan Harga Pengajuan
                    </dt>
                    <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
                      {submittedRecord.harga ? formatRupiah(submittedRecord.harga) : "—"}
                    </dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-xs font-medium leading-4 text-foreground">ISBN</dt>
                    <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
                      {submittedRecord.isbn || "—"}
                    </dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-xs font-medium leading-4 text-foreground">Tahun Terbit</dt>
                    <dd className="text-sm font-medium leading-5 tabular-nums text-foreground">
                      {submittedRecord.tahunTerbit || "—"}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Sinopsis, Penulis & Berkas */}
              <div className="space-y-4 rounded-lg border border-border/80 bg-muted/20 p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Sinopsis, Penulis &amp; Berkas
                </h2>
                <div className="space-y-1">
                  <span className="block text-xs font-medium leading-4 text-foreground">
                    Deskripsi Karya
                  </span>
                  <p className="text-sm font-normal leading-6 text-foreground">
                    {submittedRecord.deskripsi || "—"}
                  </p>
                </div>
                <div className="space-y-1 border-t border-border/70 pt-3">
                  <span className="block text-xs font-medium leading-4 text-foreground">
                    Daftar Penulis
                  </span>
                  <p className="text-sm font-medium leading-5 text-foreground">
                    {formatAuthors(submittedRecord.daftarPenulis, submittedRecord.penulis)}
                  </p>
                </div>

                <div className="space-y-2 border-t border-border/70 pt-3">
                  <span className="block text-xs font-medium leading-4 text-foreground">
                    Dokumen Preview
                  </span>
                  {submittedPreview.length > 0 ? (
                    <div className="space-y-2">
                      {submittedPreview.map((asset, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                              <FileText className="size-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {asset.nama}
                              </p>
                              <p className="text-xs font-normal text-muted-foreground">
                                {asset.tipe} · {asset.ukuran}
                              </p>
                            </div>
                          </div>
                          {asset.url && (
                            <a
                              href={asset.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={buttonVariants({ variant: "outline", size: "sm" })}
                            >
                              Buka <ExternalLink className="size-3.5" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm font-normal leading-5 text-muted-foreground">—</p>
                  )}
                </div>

                {submittedAttachments.length > 0 && (
                  <div className="space-y-2 border-t border-border/70 pt-3">
                    <span className="block text-xs font-medium leading-4 text-foreground">
                      Gambar Produk ({submittedAttachments.length})
                    </span>
                    <div className="space-y-2">
                      {submittedAttachments.map((asset, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                              <FileText className="size-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {asset.nama}
                              </p>
                              <p className="text-xs font-normal text-muted-foreground">
                                {asset.tipe} · {asset.ukuran}
                              </p>
                            </div>
                          </div>
                          {asset.url && (
                            <a
                              href={asset.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={buttonVariants({ variant: "outline", size: "sm" })}
                            >
                              Buka <ExternalLink className="size-3.5" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-center pt-2">
              <Button type="button" onClick={resetForm}>
                Ajukan Karya Lain
              </Button>
            </div>
          </SectionCard>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sidebar px-4 py-8 text-foreground md:px-8 md:py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Form Page Header */}
        <header className="rounded-xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookOpen className="size-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold leading-7 tracking-tight text-foreground">
                Formulir Pengajuan Publikasi
              </h1>
              <p className="text-sm font-normal leading-5 text-muted-foreground">
                Lengkapi informasi karya dan unggah berkas naskah untuk diteruskan ke tim admin LPPM UPNVJ Press.
              </p>
            </div>
          </div>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Informasi Karya */}
          <SectionCard
            title="Informasi Karya"
            description="Field bertanda * wajib diisi. Daftar kategori tersinkron langsung dengan katalog admin."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-sm font-medium text-foreground">
                  Judul Karya <span className="text-destructive">*</span>
                </label>
                <Input
                  placeholder="Contoh: Pengantar Hukum Digital"
                  value={judulKarya}
                  onChange={(e) => {
                    setJudulKarya(e.target.value);
                    clearError("judulKarya");
                  }}
                  aria-invalid={Boolean(errors.judulKarya)}
                />
                {errors.judulKarya && (
                  <p className="text-xs font-medium text-destructive">
                    Judul karya minimal 3 karakter.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={loadingCategories ? undefined : "submission-category"} className="block text-sm font-medium text-foreground">
                    Kategori <span className="text-destructive">*</span>
                  </label>
                  {categoryLoadError && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => void handleRetryCategories()}
                    >
                      <RefreshCw className="size-3" /> Muat ulang
                    </Button>
                  )}
                </div>
                {loadingCategories ? (
                  <StoreLoading label="Memuat kategori pengajuan">
                    <Skeleton className="h-9 w-full" />
                  </StoreLoading>
                ) : (
                  <Select
                    value={kategori}
                    disabled={categories.length === 0}
                    onValueChange={(val) => {
                      setKategori(val ?? "");
                      clearError("kategori");
                    }}
                  >
                    <SelectTrigger id="submission-category" aria-invalid={Boolean(errors.kategori)} className="w-full">
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.nama}>
                          {cat.nama}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {categoryLoadError && (
                  <p className="text-xs font-medium text-destructive">{categoryLoadError}</p>
                )}
                {errors.kategori && (
                  <p className="text-xs font-medium text-destructive">Kategori wajib dipilih.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">
                  Usulan Harga Pengajuan
                </label>
                <div className="relative">
                  <span
                    className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium ${
                      harga.trim() ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    Rp
                  </span>
                  <Input
                    type="number"
                    min={0}
                    placeholder="Contoh: 145000"
                    value={harga}
                    onChange={(e) => setHarga(e.target.value)}
                    className="pl-9 tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">ISBN</label>
                <Input
                  placeholder="Contoh: 978-602-1234-56-7"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">
                  Tahun Terbit
                </label>
                <Input
                  placeholder="Contoh: 2026"
                  maxLength={8}
                  value={tahunTerbit}
                  onChange={(e) => setTahunTerbit(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-sm font-medium text-foreground">
                  Deskripsi Karya <span className="text-destructive">*</span>
                </label>
                <Textarea
                  rows={4}
                  placeholder="Tuliskan sinopsis atau ringkasan materi karya..."
                  value={deskripsi}
                  onChange={(e) => {
                    setDeskripsi(e.target.value);
                    clearError("deskripsi");
                  }}
                  aria-invalid={Boolean(errors.deskripsi)}
                  className="bg-background text-sm leading-6 text-foreground placeholder:text-muted-foreground"
                />
                {errors.deskripsi && (
                  <p className="text-xs font-medium text-destructive">Deskripsi karya wajib diisi.</p>
                )}
              </div>
            </div>
          </SectionCard>

          {/* Daftar Penulis & Kata Kunci */}
          <SectionCard
            title="Penulis & Kata Kunci"
            description="Tambahkan seluruh penulis yang berkontribusi serta kata kunci topik karya."
          >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-foreground">
                    Daftar Penulis <span className="text-destructive">*</span>
                  </label>
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => setAuthors((prev) => [...prev, ""])}
                  >
                    <Plus className="size-3.5" /> Tambah Penulis
                  </Button>
                </div>

                <div className="space-y-2">
                  {authors.map((author, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input
                        placeholder={`Nama Penulis ${idx + 1}`}
                        value={author}
                        onChange={(e) => {
                          const next = [...authors];
                          next[idx] = e.target.value;
                          setAuthors(next);
                          clearError("authors");
                        }}
                        aria-invalid={Boolean(errors.authors && !author.trim())}
                        className="flex-1"
                      />
                      {authors.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setAuthors((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label={`Hapus penulis ${idx + 1}`}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          Hapus
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
                {errors.authors && (
                  <p className="text-xs font-medium text-destructive">
                    Minimal satu nama penulis wajib diisi.
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <label className="block text-sm font-medium text-foreground">
                  Kata Kunci
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Ketik kata kunci lalu tekan Enter"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddKeyword();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddKeyword}
                    className="shrink-0"
                  >
                    Tambah
                  </Button>
                </div>

                {keywords.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {keywords.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => setKeywords((prev) => prev.filter((item) => item !== tag))}
                          aria-label={`Hapus kata kunci ${tag}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs font-normal text-muted-foreground">
                    Belum ada kata kunci ditambahkan.
                  </p>
                )}
              </div>
            </div>
          </SectionCard>

          {/* Aset / Dokumen Preview & Gambar Produk */}
          <SectionCard
            title="Dokumen Preview & Gambar Produk"
            description="Unggah dokumen pratinjau (PDF) untuk pembaca publik serta gambar sampul atau foto pendukung produk."
          >
            <div className="space-y-6">
              {/* Input Khusus Dokumen Preview */}
              <div className="space-y-2">
                <div>
                  <label className="block text-sm font-medium text-foreground">
                    Dokumen Preview
                  </label>
                  <p className="mt-1 text-xs font-normal leading-5 text-muted-foreground">
                    Pilih 1 berkas PDF pratinjau buku (mis. contoh halaman, daftar isi, atau cuplikan isi) yang akan ditampilkan kepada pembaca publik sebelum membeli.
                  </p>
                </div>

                {previewFile ? (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                        <FileText className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-foreground">
                            {previewFile.name}
                          </p>
                          <span className="shrink-0 rounded-md border border-border bg-background px-2 py-0.5 text-xs font-medium text-foreground">
                            Dokumen Preview
                          </span>
                        </div>
                        <p className="text-xs font-normal text-muted-foreground">
                          {formatBytes(previewFile.size)}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => setPreviewFile(null)}
                      aria-label={`Hapus dokumen preview ${previewFile.name}`}
                    >
                      <X className="size-3.5" />
                      Hapus
                    </Button>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsPreviewDragging(true);
                    }}
                    onDragLeave={() => setIsPreviewDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsPreviewDragging(false);
                      handleSelectPreviewFile(e.dataTransfer.files);
                    }}
                    onClick={() => previewInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        previewInputRef.current?.click();
                      }
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-dashed px-5 py-4 transition-colors ${
                      isPreviewDragging
                        ? "border-primary bg-muted/60"
                        : "border-border bg-muted/30 hover:border-foreground/40 hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                        <Upload className="size-4" />
                      </div>
                      <div className="space-y-0.5 text-left">
                        <p className="text-sm font-medium text-foreground">
                          Pilih atau seret dokumen preview ke sini
                        </p>
                        <p className="text-xs font-normal text-muted-foreground">
                          Khusus format PDF (maks. 25 MB)
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground shadow-xs">
                      Pilih File
                    </span>
                    <input
                      ref={previewInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={(e) => {
                        handleSelectPreviewFile(e.target.files);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </div>
                )}
              </div>

              {/* Input Gambar Produk */}
              <div className="space-y-2.5 border-t border-border pt-5">
                <div>
                  <label className="block text-sm font-medium text-foreground">
                    Gambar Produk
                  </label>
                  <p className="mt-1 text-xs font-normal leading-5 text-muted-foreground">
                    Tambahkan gambar sampul atau foto produk pendukung (bisa lebih dari satu gambar).
                  </p>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleAddFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-7 text-center transition-colors ${
                    isDragging
                      ? "border-primary bg-muted/60"
                      : "border-border bg-muted/30 hover:border-foreground/40 hover:bg-muted/50"
                  }`}
                >
                  <div className="flex size-10 items-center justify-center rounded-md bg-muted text-foreground">
                    <Upload className="size-5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">
                      Klik untuk memilih gambar atau seret ke area ini
                    </p>
                    <p className="text-xs font-normal text-muted-foreground">
                      Format JPG, PNG, atau WEBP (maks. total 22 MB per pengiriman)
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      handleAddFiles(e.target.files);
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                </div>

                {queuedFiles.length > 0 && (
                  <div className="space-y-2">
                    {queuedFiles.map(({ id, file }) => (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                            <FileText className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">{file.name}</p>
                            <p className="text-xs font-normal text-muted-foreground">
                              {formatBytes(file.size)}
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setQueuedFiles((prev) => prev.filter((item) => item.id !== id))}
                          aria-label={`Hapus ${file.name}`}
                        >
                          <X className="size-3.5" />
                          Hapus
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </SectionCard>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-6 py-4 shadow-xs">
            <p className="text-xs font-normal text-muted-foreground">
              Setelah dikirim, pengajuan langsung diteruskan ke halaman Pengajuan Publish admin.
            </p>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Mengirim Pengajuan..." : "Kirim Pengajuan Publikasi"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
