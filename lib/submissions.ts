import { apiRequest, type ApiResponse } from "@/lib/api";
import {
  inferUploadMimeType,
  uploadFileToSignedUrl,
  type SignedUploadEntry,
} from "@/lib/file";
import type { PublishSubmission } from "@/lib/types";

export interface PublicCategory {
  id: string;
  nama: string;
  deskripsi?: string;
}

export interface QueuedSubmissionFile {
  id: string;
  file: File;
}

export const SUBMISSION_MAX_FILE_BYTES = 25 * 1024 * 1024;
export const SUBMISSION_MAX_FILES_PER_REQUEST = 15;

export const ACCEPTED_PREVIEW_MIME_TYPES = new Set(["application/pdf"]);
export const ACCEPTED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function fetchPublicCategories(signal?: AbortSignal): Promise<ApiResponse<PublicCategory[]>> {
  return apiRequest<PublicCategory[]>("/categories", { method: "GET", signal }, null);
}

export function validateSubmissionPreviewFile(
  file: File,
): { ok: true; file: File } | { ok: false; error: string } {
  const mimeType = inferUploadMimeType(file).toLowerCase();
  if (!ACCEPTED_PREVIEW_MIME_TYPES.has(mimeType)) {
    return {
      ok: false,
      error: `Format "${file.name}" tidak didukung. Dokumen preview wajib berformat PDF.`,
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: `File "${file.name}" kosong atau tidak valid.` };
  }
  if (file.size > SUBMISSION_MAX_FILE_BYTES) {
    return { ok: false, error: `File "${file.name}" melebihi batas 25 MB.` };
  }
  return { ok: true, file };
}

export function validateSubmissionImageFiles(
  incoming: File[],
): { accepted: QueuedSubmissionFile[]; errors: string[] } {
  const accepted: QueuedSubmissionFile[] = [];
  const errors: string[] = [];

  for (const file of incoming) {
    const mimeType = inferUploadMimeType(file).toLowerCase();
    if (!ACCEPTED_IMAGE_MIME_TYPES.has(mimeType)) {
      errors.push(
        `Format "${file.name}" tidak didukung. Gambar produk harus berformat JPG, PNG, atau WEBP.`,
      );
      continue;
    }
    if (file.size <= 0) {
      errors.push(`File "${file.name}" kosong atau tidak valid.`);
      continue;
    }
    if (file.size > SUBMISSION_MAX_FILE_BYTES) {
      errors.push(`File "${file.name}" melebihi batas 25 MB.`);
      continue;
    }
    accepted.push({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
    });
  }

  return { accepted, errors };
}

export function validateSubmissionFields(input: {
  judulKarya: string;
  kategori: string;
  deskripsi: string;
  authors: string[];
}): { cleanAuthors: string[]; errors: Record<string, boolean> } {
  const cleanAuthors = input.authors.map((item) => item.trim()).filter(Boolean);
  const errors: Record<string, boolean> = {};

  if (input.judulKarya.trim().length < 3) errors.judulKarya = true;
  if (!input.kategori.trim()) errors.kategori = true;
  if (!input.deskripsi.trim()) errors.deskripsi = true;
  if (cleanAuthors.length === 0) errors.authors = true;

  return { cleanAuthors, errors };
}

export async function submitPublicSubmission(params: {
  judulKarya: string;
  kategori: string;
  cleanAuthors: string[];
  isbn: string;
  tahunTerbit: string;
  harga: string;
  deskripsi: string;
  keywords: string[];
  previewFile: File | null;
  queuedFiles: QueuedSubmissionFile[];
}): Promise<ApiResponse<PublishSubmission>> {
  const filesToUpload = [
    ...(params.previewFile ? [{ file: params.previewFile, isPreview: true }] : []),
    ...params.queuedFiles.map(({ file }) => ({ file, isPreview: false })),
  ].slice(0, SUBMISSION_MAX_FILES_PER_REQUEST);

  let uploadedAssets: Array<{
    nama: string;
    tipe: string;
    ukuran: string;
    url: string;
    isPreview: boolean;
  }> = [];

  if (filesToUpload.length > 0) {
    const signRes = await apiRequest<{ uploads: SignedUploadEntry[] }>(
      "/submissions/public/sign-upload",
      {
        method: "POST",
        body: JSON.stringify({
          files: filesToUpload.map(({ file, isPreview }) => ({
            filename: file.name,
            mimeType: inferUploadMimeType(file),
            sizeBytes: file.size,
            isPreview,
          })),
        }),
      },
      null,
    );

    if (!signRes.ok || !signRes.data?.uploads || signRes.data.uploads.length !== filesToUpload.length) {
      return {
        ok: false,
        status: signRes.status,
        message: signRes.message || "Gagal menyiapkan signed upload URL untuk lampiran pengajuan.",
      };
    }

    const uploads = signRes.data.uploads;
    await Promise.all(
      uploads.map((entry, index) =>
        uploadFileToSignedUrl(filesToUpload[index].file, entry.signedUrl, entry.mimeType),
      ),
    );

    uploadedAssets = uploads.map((entry) => ({
      nama: entry.nama,
      tipe: entry.tipe,
      ukuran: entry.ukuran,
      url: entry.publicUrl,
      isPreview: entry.isPreview,
    }));
  }

  const parsedPrice = params.harga.trim() ? Number(params.harga.trim()) : undefined;

  return apiRequest<PublishSubmission>(
    "/submissions/public",
    {
      method: "POST",
      body: JSON.stringify({
        judulKarya: params.judulKarya.trim(),
        kategori: params.kategori.trim(),
        penulis: params.cleanAuthors[0],
        daftarPenulis: params.cleanAuthors,
        isbn: params.isbn.trim() || undefined,
        tahunTerbit: params.tahunTerbit.trim() || undefined,
        harga:
          parsedPrice !== undefined && Number.isFinite(parsedPrice) && parsedPrice >= 0
            ? Math.round(parsedPrice)
            : undefined,
        deskripsi: params.deskripsi.trim(),
        kataKunci: params.keywords,
        aset: uploadedAssets,
      }),
    },
    null,
  );
}
