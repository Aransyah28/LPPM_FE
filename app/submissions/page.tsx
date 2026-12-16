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

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionCard } from "@/components/ui/section-card";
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
const ACCEPTED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export default function PublicSubmissionFormPage() {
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
    const mimeType = inferUploadMimeType(file);
    if (!ACCEPTED_MIME_TYPES.has(mimeType)) {
      toast.error(
        `Format "${file.name}" tidak didukung. Gunakan PDF, DOC/DOCX, JPG, PNG, atau WEBP.`,
      );
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast.error(`File "${file.name}" melebihi batas 25 MB.`);
      return;
    }
    const attachmentsTotal = queuedFiles.reduce((sum, item) => sum + item.file.size, 0);
    if (attachmentsTotal + file.size > MAX_TOTAL_BINARY_BYTES) {
      toast.error("Total ukuran dokumen preview dan lampiran melebihi batas 22 MB per pengiriman.");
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
      const mimeType = inferUploadMimeType(file);
      if (!ACCEPTED_MIME_TYPES.has(mimeType)) {
        toast.error(`Format "${file.name}" tidak didukung. Gunakan PDF, DOC/DOCX, JPG, PNG, atau WEBP.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`File "${file.name}" melebihi batas 25 MB.`);
        continue;
      }
      if (runningTotal + file.size > MAX_TOTAL_BINARY_BYTES) {
        toast.error("Total ukuran semua lampiran melebihi batas 22 MB per pengiriman.");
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
        null,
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
      <div className="min-h-screen bg-slate-50 px-4 py-10 md:px-8">
        <div className="mx-auto max-w-3xl space-y-6">
          <SectionCard>
            <div className="flex flex-col items-center space-y-4 py-4 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="size-6" />
              </div>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold leading-8 tracking-tight text-slate-900">
                  Pengajuan Publikasi Terkirim
                </h1>
                <p className="text-sm font-normal leading-5 text-slate-600">
                  Data karya dan lampiran sudah tersimpan otomatis untuk ditinjau oleh admin LPPM.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-5 rounded-xl border border-slate-200 bg-slate-50 p-5 md:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Nomor Pengajuan
                </span>
                <p className="text-sm font-medium leading-5 text-slate-900">
                  {submittedRecord.kode || submittedRecord.id}
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Tanggal Pengajuan
                </span>
                <p className="text-sm font-medium leading-5 tabular-nums text-slate-900">
                  {submittedRecord.tanggalPengajuan}
                </p>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Judul Karya
                </span>
                <p className="text-sm font-medium leading-5 text-slate-900">
                  {submittedRecord.judulKarya}
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Kategori
                </span>
                <p className="text-sm font-medium leading-5 text-slate-900">
                  {submittedRecord.kategori}
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Usulan Harga Pengajuan
                </span>
                <p className="text-sm font-medium leading-5 tabular-nums text-slate-900">
                  {submittedRecord.harga ? formatRupiah(submittedRecord.harga) : "—"}
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  ISBN
                </span>
                <p className="text-sm font-medium leading-5 tabular-nums text-slate-900">
                  {submittedRecord.isbn || "—"}
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Tahun Terbit
                </span>
                <p className="text-sm font-medium leading-5 tabular-nums text-slate-900">
                  {submittedRecord.tahunTerbit || "—"}
                </p>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Deskripsi Karya
                </span>
                <p className="text-sm font-medium leading-6 text-slate-900">
                  {submittedRecord.deskripsi || "—"}
                </p>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Daftar Penulis
                </span>
                <p className="text-sm font-medium leading-5 text-slate-900">
                  {formatAuthors(submittedRecord.daftarPenulis, submittedRecord.penulis)}
                </p>
              </div>
              <div className="space-y-2 md:col-span-2">
                <span className="block text-xs font-medium leading-4 text-slate-600">
                  Dokumen Preview
                </span>
                {submittedPreview.length > 0 ? (
                  <div className="space-y-2">
                    {submittedPreview.map((asset, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileText className="size-4 shrink-0 text-blue-700" />
                          <span className="truncate text-sm font-medium text-slate-900">
                            {asset.nama}
                          </span>
                          <span className="shrink-0 text-xs font-normal text-slate-600">
                            ({asset.tipe} · {asset.ukuran})
                          </span>
                        </div>
                        {asset.url && (
                          <a
                            href={asset.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                          >
                            Buka <ExternalLink className="size-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm font-medium leading-5 text-slate-500">—</p>
                )}
              </div>
              {submittedAttachments.length > 0 && (
                <div className="space-y-2 md:col-span-2">
                  <span className="block text-xs font-medium leading-4 text-slate-600">
                    Lampiran Naskah &amp; Berkas Lainnya ({submittedAttachments.length})
                  </span>
                  <div className="space-y-2">
                    {submittedAttachments.map((asset, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileText className="size-4 shrink-0 text-blue-700" />
                          <span className="truncate text-sm font-medium text-slate-900">
                            {asset.nama}
                          </span>
                          <span className="shrink-0 text-xs font-normal text-slate-600">
                            ({asset.tipe} · {asset.ukuran})
                          </span>
                        </div>
                        {asset.url && (
                          <a
                            href={asset.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                          >
                            Buka <ExternalLink className="size-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-center">
              <Button
                type="button"
                onClick={resetForm}
                className="h-10 bg-blue-600 px-6 text-xs font-medium text-white hover:bg-blue-700"
              >
                Ajukan Karya Lain
              </Button>
            </div>
          </SectionCard>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Form Page Header */}
        <header className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <BookOpen className="size-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold leading-8 tracking-tight text-slate-900">
                Formulir Pengajuan Publikasi
              </h1>
              <p className="text-sm font-normal leading-5 text-slate-600">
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
                <label className="block text-xs font-medium leading-4 text-slate-600">
                  Judul Karya <span className="text-rose-600">*</span>
                </label>
                <Input
                  placeholder="Contoh: Pengantar Hukum Digital"
                  value={judulKarya}
                  onChange={(e) => {
                    setJudulKarya(e.target.value);
                    clearError("judulKarya");
                  }}
                  className={`h-10 bg-white text-sm font-medium text-slate-900 ${
                    errors.judulKarya ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-300"
                  }`}
                />
                {errors.judulKarya && (
                  <p className="text-xs font-medium text-rose-600">
                    Judul karya minimal 3 karakter.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium leading-4 text-slate-600">
                    Kategori <span className="text-rose-600">*</span>
                  </label>
                  {categoryLoadError && (
                    <button
                      type="button"
                      onClick={() => void handleRetryCategories()}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                    >
                      <RefreshCw className="size-3" /> Muat ulang
                    </button>
                  )}
                </div>
                <Select
                  value={kategori}
                  disabled={loadingCategories || categories.length === 0}
                  onValueChange={(val) => {
                    setKategori(val ?? "");
                    clearError("kategori");
                  }}
                >
                  <SelectTrigger
                    className={`h-10 w-full bg-white text-sm font-medium text-slate-900 ${
                      errors.kategori ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-300"
                    }`}
                  >
                    <SelectValue
                      placeholder={loadingCategories ? "Memuat kategori..." : "Pilih kategori"}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.nama}>
                        {cat.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {categoryLoadError && (
                  <p className="text-xs font-medium text-rose-600">{categoryLoadError}</p>
                )}
                {errors.kategori && (
                  <p className="text-xs font-medium text-rose-600">Kategori wajib dipilih.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium leading-4 text-slate-600">
                  Usulan Harga Pengajuan
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-600">
                    Rp
                  </span>
                  <Input
                    type="number"
                    min={0}
                    placeholder="Contoh: 145000"
                    value={harga}
                    onChange={(e) => setHarga(e.target.value)}
                    className="h-10 border-slate-300 bg-white pl-9 text-sm font-medium tabular-nums text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium leading-4 text-slate-600">ISBN</label>
                <Input
                  placeholder="Contoh: 978-602-1234-56-7"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  className="h-10 border-slate-300 bg-white text-sm font-medium tabular-nums text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium leading-4 text-slate-600">
                  Tahun Terbit
                </label>
                <Input
                  placeholder="Contoh: 2026"
                  maxLength={8}
                  value={tahunTerbit}
                  onChange={(e) => setTahunTerbit(e.target.value)}
                  className="h-10 border-slate-300 bg-white text-sm font-medium tabular-nums text-slate-900"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-xs font-medium leading-4 text-slate-600">
                  Deskripsi Karya <span className="text-rose-600">*</span>
                </label>
                <Textarea
                  rows={4}
                  placeholder="Tuliskan sinopsis atau ringkasan materi karya..."
                  value={deskripsi}
                  onChange={(e) => {
                    setDeskripsi(e.target.value);
                    clearError("deskripsi");
                  }}
                  className={`bg-white text-sm font-medium leading-6 text-slate-900 ${
                    errors.deskripsi ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-300"
                  }`}
                />
                {errors.deskripsi && (
                  <p className="text-xs font-medium text-rose-600">Deskripsi karya wajib diisi.</p>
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
                  <label className="block text-xs font-medium leading-4 text-slate-600">
                    Daftar Penulis <span className="text-rose-600">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setAuthors((prev) => [...prev, ""])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                  >
                    <Plus className="size-3.5" /> Tambah Penulis
                  </button>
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
                        className={`h-9 bg-white text-sm font-medium text-slate-900 ${
                          errors.authors ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-300"
                        }`}
                      />
                      {authors.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setAuthors((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label={`Hapus penulis ${idx + 1}`}
                          className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-rose-600"
                        >
                          <X className="size-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {errors.authors && (
                  <p className="text-xs font-medium text-rose-600">
                    Minimal satu nama penulis wajib diisi.
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-medium leading-4 text-slate-600">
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
                    className="h-9 border-slate-300 bg-white text-sm font-medium text-slate-900"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddKeyword}
                    className="h-9 shrink-0 border-slate-300 bg-white px-3 text-xs font-medium text-slate-700"
                  >
                    Tambah
                  </Button>
                </div>

                {keywords.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {keywords.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => setKeywords((prev) => prev.filter((item) => item !== tag))}
                          aria-label={`Hapus kata kunci ${tag}`}
                          className="rounded-full text-slate-500 hover:text-rose-600"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Belum ada kata kunci ditambahkan.</p>
                )}
              </div>
            </div>
          </SectionCard>

          {/* Aset / Lampiran Media */}
          <SectionCard
            title="Dokumen Preview & Lampiran Media"
            description="Unggah dokumen pratinjau untuk pembaca publik serta berkas naskah dan pendukung lainnya."
          >
            <div className="space-y-6">
              {/* Input Khusus Dokumen Preview */}
              <div className="space-y-2">
                <div>
                  <label className="block text-xs font-medium leading-4 text-slate-600">
                    Dokumen Preview
                  </label>
                  <p className="mt-1 text-xs font-normal leading-5 text-slate-600">
                    Pilih 1 berkas pratinjau buku (mis. contoh halaman PDF, daftar isi, atau cuplikan isi) yang akan ditampilkan kepada pembaca publik sebelum membeli.
                  </p>
                </div>

                {previewFile ? (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50/50 px-3.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-blue-100 text-blue-700">
                        <FileText className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {previewFile.name}
                          </p>
                          <span className="shrink-0 rounded-full border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-medium text-blue-700">
                            Dokumen Preview
                          </span>
                        </div>
                        <p className="text-xs font-normal text-slate-600">
                          {formatBytes(previewFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewFile(null)}
                      aria-label={`Hapus dokumen preview ${previewFile.name}`}
                      className="rounded p-1 text-slate-500 hover:bg-white hover:text-rose-600"
                    >
                      <X className="size-4" />
                    </button>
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
                    className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-dashed px-5 py-4 transition-colors ${
                      isPreviewDragging
                        ? "border-blue-500 bg-blue-50/70"
                        : "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                        <Upload className="size-4" />
                      </div>
                      <div className="space-y-0.5 text-left">
                        <p className="text-sm font-medium text-slate-900">
                          Pilih atau seret dokumen preview ke sini
                        </p>
                        <p className="text-xs font-normal text-slate-600">
                          Format PDF, DOC, DOCX, JPG, PNG, atau WEBP (maks. 25 MB)
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
                      Pilih File
                    </span>
                    <input
                      ref={previewInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => {
                        handleSelectPreviewFile(e.target.files);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </div>
                )}
              </div>

              {/* Input Lampiran Berkas Lainnya */}
              <div className="space-y-2.5 border-t border-slate-200 pt-5">
                <div>
                  <label className="block text-xs font-medium leading-4 text-slate-600">
                    Lampiran Naskah &amp; Berkas Lainnya
                  </label>
                  <p className="mt-1 text-xs font-normal leading-5 text-slate-600">
                    Tambahkan naskah lengkap atau dokumen pendukung lain (bisa lebih dari satu berkas).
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
                  className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-7 text-center transition-colors ${
                    isDragging
                      ? "border-blue-500 bg-blue-50/70"
                      : "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex size-10 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                    <Upload className="size-5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-slate-900">
                      Klik untuk memilih berkas atau seret ke area ini
                    </p>
                    <p className="text-xs font-normal text-slate-600">
                      Format PDF, DOC, DOCX, JPG, PNG, atau WEBP (maks. total 22 MB per pengiriman)
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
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
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-700">
                            <FileText className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{file.name}</p>
                            <p className="text-xs font-normal text-slate-600">
                              {formatBytes(file.size)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setQueuedFiles((prev) => prev.filter((item) => item.id !== id))}
                          aria-label={`Hapus ${file.name}`}
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-rose-600"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </SectionCard>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-xs">
            <p className="text-xs font-normal text-slate-600">
              Setelah dikirim, pengajuan langsung diteruskan ke halaman Pengajuan Publish admin.
            </p>
            <Button
              type="submit"
              disabled={submitting}
              className="h-10 bg-blue-600 px-6 text-xs font-medium text-white shadow-xs hover:bg-blue-700"
            >
              {submitting ? "Mengirim Pengajuan..." : "Kirim Pengajuan Publikasi"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
