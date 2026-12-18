import { apiRequest, type ApiResponse } from "@/lib/api";
import { fileToBase64, inferUploadMimeType } from "@/lib/file";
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
export const SUBMISSION_MAX_TOTAL_BINARY_BYTES = 22 * 1024 * 1024;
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
  attachmentsTotalBytes: number,
): { ok: true; file: File } | { ok: false; error: string } {
  const mimeType = inferUploadMimeType(file).toLowerCase();
  if (!ACCEPTED_PREVIEW_MIME_TYPES.has(mimeType)) {
    return {
      ok: false,
      error: `Format "${file.name}" tidak didukung. Dokumen preview wajib berformat PDF.`,
    };
  }
  if (file.size > SUBMISSION_MAX_FILE_BYTES) {
    return { ok: false, error: `File "${file.name}" melebihi batas 25 MB.` };
  }
  if (attachmentsTotalBytes + file.size > SUBMISSION_MAX_TOTAL_BINARY_BYTES) {
    return {
      ok: false,
      error: "Total ukuran dokumen preview dan gambar produk melebihi batas 22 MB per pengiriman.",
    };
  }
  return { ok: true, file };
}

export function validateSubmissionImageFiles(
  incoming: File[],
  currentTotalBytes: number,
): { accepted: QueuedSubmissionFile[]; errors: string[] } {
  let runningTotal = currentTotalBytes;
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
    if (file.size > SUBMISSION_MAX_FILE_BYTES) {
      errors.push(`File "${file.name}" melebihi batas 25 MB.`);
      continue;
    }
    if (runningTotal + file.size > SUBMISSION_MAX_TOTAL_BINARY_BYTES) {
      errors.push(
        "Total ukuran dokumen preview dan gambar produk melebihi batas 22 MB per pengiriman.",
      );
      break;
    }
    runningTotal += file.size;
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
  const encodedPreview = params.previewFile
    ? [
        {
          filename: params.previewFile.name,
          mimeType: inferUploadMimeType(params.previewFile),
          sizeBytes: params.previewFile.size,
          isPreview: true,
          contentBase64: await fileToBase64(params.previewFile),
        },
      ]
    : [];

  const encodedAttachments = await Promise.all(
    params.queuedFiles.map(async ({ file }) => ({
      filename: file.name,
      mimeType: inferUploadMimeType(file),
      sizeBytes: file.size,
      isPreview: false,
      contentBase64: await fileToBase64(file),
    })),
  );

  const encodedFiles = [...encodedPreview, ...encodedAttachments].slice(
    0,
    SUBMISSION_MAX_FILES_PER_REQUEST,
  );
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
        files: encodedFiles,
      }),
    },
    null,
  );
}
