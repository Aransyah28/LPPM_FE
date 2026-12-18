import { isWithinLocalDateRange, parseFlexibleDate } from "@/lib/format";
import type { PublishSubmission, SubmissionAsset } from "@/lib/types";

export const ADMIN_SUBMISSIONS_PAGE_SIZE = 15;
export type SubmissionSortField = "kode" | "judul" | "kategori" | "tanggal";

export const SUBMISSION_IMAGE_ASSET_TYPES = new Set([
  "JPG",
  "JPEG",
  "PNG",
  "WEBP",
]);

export interface FilterAdminSubmissionsOptions {
  searchQuery: string;
  startDate: string;
  endDate: string;
  sortField: SubmissionSortField;
  sortDirection: "asc" | "desc";
}

export function filterAndSortAdminSubmissions(
  submissions: PublishSubmission[],
  options: FilterAdminSubmissionsOptions,
): PublishSubmission[] {
  const { searchQuery, startDate, endDate, sortField, sortDirection } = options;
  const q = searchQuery.trim().toLowerCase();

  const filtered = submissions.filter((item) => {
    if (q) {
      const matchQuery =
        (item.kode || item.id).toLowerCase().includes(q) ||
        item.judulKarya.toLowerCase().includes(q) ||
        item.kategori.toLowerCase().includes(q) ||
        (item.penulis || "").toLowerCase().includes(q);
      if (!matchQuery) return false;
    }

    if (startDate || endDate) {
      const itemTime = parseFlexibleDate(item.createdAt, item.tanggalPengajuan);
      if (!isWithinLocalDateRange(itemTime, startDate, endDate)) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    let comparison = 0;

    if (sortField === "kode") {
      comparison = (a.kode || a.id).localeCompare(b.kode || b.id, "id", {
        numeric: true,
      });
    } else if (sortField === "judul") {
      comparison = a.judulKarya.localeCompare(b.judulKarya, "id");
    } else if (sortField === "kategori") {
      comparison = a.kategori.localeCompare(b.kategori, "id");
    } else if (sortField === "tanggal") {
      const tsA = parseFlexibleDate(a.createdAt, a.tanggalPengajuan);
      const tsB = parseFlexibleDate(b.createdAt, b.tanggalPengajuan);
      comparison = tsA - tsB;
    }

    return sortDirection === "asc" ? comparison : -comparison;
  });
}

export function hasSubmissionAssetUrl(file: SubmissionAsset): boolean {
  return Boolean(file.url && /^https?:\/\//i.test(file.url));
}

export function isImageSubmissionAsset(file: SubmissionAsset): boolean {
  return SUBMISSION_IMAGE_ASSET_TYPES.has(file.tipe.toUpperCase());
}

export function isPreviewableSubmissionAsset(file: SubmissionAsset): boolean {
  const upperType = file.tipe.toUpperCase();
  return (
    hasSubmissionAssetUrl(file) &&
    (upperType === "PDF" || SUBMISSION_IMAGE_ASSET_TYPES.has(upperType))
  );
}

export function partitionSubmissionAssets(assets: SubmissionAsset[] | undefined) {
  const allAssets = assets ?? [];
  return {
    previewAssets: allAssets.filter((item) => Boolean(item.isPreview)),
    attachmentAssets: allAssets.filter((item) => !item.isPreview),
  };
}

export function resolveSubmissionAuthors(submission: PublishSubmission): string[] {
  if (submission.daftarPenulis?.length) return submission.daftarPenulis;
  return submission.penulis ? [submission.penulis] : [];
}
