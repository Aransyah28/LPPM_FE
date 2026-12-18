import { inferUploadMimeType } from "@/lib/file";
import { formatDimensionValue } from "@/lib/format";
import type { Book, ProductStatus, PublishSubmission } from "@/lib/types";

export const ALLOWED_PRODUCT_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PRODUCT_PREVIEW_BYTES = 25 * 1024 * 1024;
export const MAX_PRODUCT_UPLOAD_BATCH = 10;

export const PREVIEWABLE_DOCUMENT_TYPES = new Set([
  "PDF",
  "JPG",
  "JPEG",
  "PNG",
  "WEBP",
]);
export const IMAGE_PREVIEW_TYPES = new Set(["JPG", "JPEG", "PNG", "WEBP"]);

export interface ProductFormInitialValues {
  judul: string;
  kategori: string;
  deskripsi: string;
  isbn: string;
  tahunTerbit: string;
  harga: string;
  status: ProductStatus;
  berat: string;
  panjang: string;
  lebar: string;
  tinggi: string;
  kataKunci: string[];
  daftarPenulis: string[];
  gambarProduk: string[];
  previewDokumen?: Book["previewDokumen"];
  discount?: Book["discount"];
}

export interface ProductFormSubmitPayload {
  judul: string;
  penulis: string;
  harga: number;
  kategori: string;
  deskripsi: string;
  isbn: string;
  tahunTerbit: string;
  status: ProductStatus;
  berat: number;
  panjang: number;
  lebar: number;
  tinggi: number;
  kataKunci: string[];
  daftarPenulis: string[];
  gambarProduk: string[];
  previewDokumen?: Book["previewDokumen"];
  originalPrice?: number | null;
  discountLabel?: string | null;
  coverUrl: string;
  terakhirDiubah: string;
}

export function parseNumericDigits(raw: string): number {
  return Number.parseInt(raw.replace(/\D/g, ""), 10) || 0;
}

export function clampDiscountPercent(pct: number): number {
  return Math.max(1, Math.min(99, pct));
}

export function computeInitialDiscountState(
  initialValues: ProductFormInitialValues,
) {
  const initialOriginalPrice = initialValues.discount?.originalPrice;
  const initialHargaNum = Number(initialValues.harga || 0);
  const hasInitialDiscount = Boolean(
    initialOriginalPrice && initialOriginalPrice > initialHargaNum,
  );
  const initialDiscountPct =
    hasInitialDiscount && initialOriginalPrice
      ? clampDiscountPercent(
          Math.round(
            ((initialOriginalPrice - initialHargaNum) / initialOriginalPrice) *
              100,
          ),
        )
      : 10;

  return {
    discountEnabled: hasInitialDiscount,
    originalPrice:
      hasInitialDiscount && initialOriginalPrice
        ? String(initialOriginalPrice)
        : "",
    discountPercent: hasInitialDiscount ? String(initialDiscountPct) : "10",
  };
}

export function calculateDiscountedSellingPrice(
  originalPrice: number,
  discountPct: number,
): number {
  const clamped = clampDiscountPercent(discountPct);
  return Math.max(0, Math.round(originalPrice * (1 - clamped / 100)));
}

export function computeDiscountSummary(
  discountEnabled: boolean,
  hargaRaw: string,
  originalPriceRaw: string,
  discountPercentRaw: string,
) {
  const parsedSellingPrice = parseNumericDigits(hargaRaw);
  const parsedOriginalPrice = parseNumericDigits(originalPriceRaw);
  const isDiscountPreviewValid =
    discountEnabled &&
    parsedOriginalPrice > parsedSellingPrice &&
    parsedSellingPrice >= 0;

  const computedDiscountPercent = isDiscountPreviewValid
    ? clampDiscountPercent(
        Math.round(
          ((parsedOriginalPrice - parsedSellingPrice) / parsedOriginalPrice) *
            100,
        ),
      )
    : clampDiscountPercent(Number.parseInt(discountPercentRaw, 10) || 10);

  return {
    parsedSellingPrice,
    parsedOriginalPrice,
    isDiscountPreviewValid,
    computedDiscountPercent,
    resolvedDiscountLabel: `Diskon ${computedDiscountPercent}%`,
  };
}

export function reorderAuthorsList(
  authors: string[],
  index: number,
  direction: "up" | "down",
): string[] {
  const targetIdx = direction === "up" ? index - 1 : index + 1;
  if (targetIdx < 0 || targetIdx >= authors.length) return authors;
  const updated = [...authors];
  [updated[index], updated[targetIdx]] = [updated[targetIdx], updated[index]];
  return updated;
}

export function removeAuthorAt(authors: string[], index: number): string[] {
  if (authors.length <= 1) return [""];
  return authors.filter((_, i) => i !== index);
}

export function filterValidProductImageFiles(files: File[]) {
  const validFiles: File[] = [];
  const errors: string[] = [];

  for (const file of files) {
    const mimeType = inferUploadMimeType(file);
    if (!ALLOWED_PRODUCT_IMAGE_TYPES.has(mimeType)) {
      errors.push(
        `Format "${file.name}" tidak didukung. Gunakan JPG, PNG, atau WEBP.`,
      );
      continue;
    }
    if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
      errors.push(`Ukuran "${file.name}" melebihi batas 5 MB per gambar.`);
      continue;
    }
    validFiles.push(file);
  }

  return { validFiles: validFiles.slice(0, MAX_PRODUCT_UPLOAD_BATCH), errors };
}

export function validateProductPreviewFile(
  file: File,
): { ok: true; file: File } | { ok: false; message: string } {
  const mimeType = inferUploadMimeType(file).toLowerCase();
  if (mimeType !== "application/pdf") {
    return { ok: false, message: "Format dokumen preview wajib PDF." };
  }
  if (file.size > MAX_PRODUCT_PREVIEW_BYTES) {
    return {
      ok: false,
      message: "Ukuran dokumen preview melebihi batas 25 MB.",
    };
  }
  return { ok: true, file };
}

export interface ProductFormValidationInput {
  judul: string;
  kategori: string;
  deskripsi: string;
  isbn: string;
  tahunTerbit: string;
  harga: string;
  discountEnabled: boolean;
  originalPrice: string;
  berat: string;
  panjang: string;
  lebar: string;
  tinggi: string;
  penulisList: string[];
  gambarList: string[];
  previewDokumen: Book["previewDokumen"];
}

export function validateProductFormInputs(input: ProductFormValidationInput) {
  const errors: Record<string, boolean> = {};
  if (!input.judul.trim()) errors.judul = true;
  if (!input.kategori) errors.kategori = true;
  if (!input.deskripsi.trim()) errors.deskripsi = true;
  if (!input.isbn.trim()) errors.isbn = true;
  if (!input.tahunTerbit.trim()) errors.tahunTerbit = true;
  if (!input.harga.trim()) errors.harga = true;
  if (input.discountEnabled) {
    const hargaCheck = parseNumericDigits(input.harga);
    const origCheck = parseNumericDigits(input.originalPrice);
    if (origCheck <= hargaCheck) errors.originalPrice = true;
  }
  if (!input.berat.trim()) errors.berat = true;
  if (!input.panjang.trim()) errors.panjang = true;
  if (!input.lebar.trim()) errors.lebar = true;
  if (!input.tinggi.trim()) errors.tinggi = true;

  const filteredAuthors = input.penulisList.map((p) => p.trim()).filter(Boolean);
  if (filteredAuthors.length === 0) errors.penulis = true;
  if (input.gambarList.length === 0) errors.gambarProduk = true;
  if (!input.previewDokumen?.url) errors.previewDokumen = true;

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    filteredAuthors,
  };
}

export function buildProductSubmitPayload(params: {
  judul: string;
  kategori: string;
  deskripsi: string;
  isbn: string;
  tahunTerbit: string;
  harga: string;
  status: ProductStatus;
  berat: string;
  panjang: string;
  lebar: string;
  tinggi: string;
  kataKunciList: string[];
  filteredAuthors: string[];
  gambarList: string[];
  primaryCoverIndex: number;
  previewDokumen: Book["previewDokumen"];
  discountEnabled: boolean;
  parsedOriginalPrice: number;
  resolvedDiscountLabel: string;
}): ProductFormSubmitPayload {
  const hargaNum = parseNumericDigits(params.harga);
  const primaryAuthor = params.filteredAuthors[0] || "Admin LPPM";
  const coverUrl =
    params.gambarList[params.primaryCoverIndex] || params.gambarList[0] || "";
  const orderedImages = coverUrl
    ? [
        coverUrl,
        ...params.gambarList.filter((_, idx) => idx !== params.primaryCoverIndex),
      ]
    : [];

  return {
    judul: params.judul.trim(),
    penulis: primaryAuthor,
    harga: hargaNum,
    kategori: params.kategori || "Umum",
    deskripsi: params.deskripsi.trim(),
    isbn: params.isbn.trim(),
    tahunTerbit: params.tahunTerbit.trim(),
    status: params.status,
    berat: Number.parseFloat(params.berat) || 0,
    panjang: Number.parseFloat(params.panjang) || 0,
    lebar: Number.parseFloat(params.lebar) || 0,
    tinggi: Number.parseFloat(params.tinggi) || 0,
    kataKunci: params.kataKunciList,
    daftarPenulis: params.filteredAuthors,
    gambarProduk: orderedImages,
    previewDokumen: params.previewDokumen ?? null,
    originalPrice: params.discountEnabled ? params.parsedOriginalPrice : null,
    discountLabel: params.discountEnabled ? params.resolvedDiscountLabel : null,
    coverUrl,
    terakhirDiubah: new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date()),
  };
}

export function buildInitialValuesFromSubmission(
  prefillSubmission?: PublishSubmission,
): ProductFormInitialValues {
  const prefillPreviewAsset = prefillSubmission?.aset?.find(
    (item) =>
      Boolean(item.isPreview && item.url && /^https?:\/\//i.test(item.url)),
  );

  return {
    judul: prefillSubmission?.judulKarya || "",
    kategori: prefillSubmission?.kategori || "",
    deskripsi: prefillSubmission?.deskripsi || "",
    isbn: prefillSubmission?.isbn || "",
    tahunTerbit: prefillSubmission?.tahunTerbit || "",
    harga: prefillSubmission?.harga ? String(prefillSubmission.harga) : "",
    status: "published",
    berat: "",
    panjang: "",
    lebar: "",
    tinggi: "",
    kataKunci: prefillSubmission?.kataKunci ?? [],
    daftarPenulis: prefillSubmission?.daftarPenulis?.length
      ? prefillSubmission.daftarPenulis
      : prefillSubmission?.penulis
        ? [prefillSubmission.penulis]
        : [""],
    gambarProduk:
      prefillSubmission?.aset
        ?.filter(
          (item) =>
            !item.isPreview &&
            Boolean(item.url && /^https?:\/\//i.test(item.url)) &&
            ["JPG", "JPEG", "PNG", "WEBP"].includes(item.tipe.toUpperCase()),
        )
        .map((item) => item.url as string) ?? [],
    previewDokumen: prefillPreviewAsset?.url
      ? {
          nama: prefillPreviewAsset.nama,
          tipe: prefillPreviewAsset.tipe,
          ukuran: prefillPreviewAsset.ukuran,
          url: prefillPreviewAsset.url,
        }
      : null,
    discount: null,
  };
}

export function buildInitialValuesFromBook(
  targetBook: Book,
): ProductFormInitialValues {
  return {
    judul: targetBook.judul || "",
    kategori: targetBook.kategori || "",
    deskripsi: targetBook.deskripsi || "",
    isbn: targetBook.isbn || "",
    tahunTerbit: targetBook.tahunTerbit || "",
    harga: String(targetBook.harga ?? ""),
    status: targetBook.status || "published",
    berat: formatDimensionValue(targetBook.berat),
    panjang: formatDimensionValue(targetBook.panjang),
    lebar: formatDimensionValue(targetBook.lebar),
    tinggi: formatDimensionValue(targetBook.tinggi),
    kataKunci: targetBook.kataKunci ?? [],
    daftarPenulis: targetBook.daftarPenulis?.length
      ? targetBook.daftarPenulis
      : [targetBook.penulis || ""],
    gambarProduk: targetBook.gambarProduk?.length
      ? targetBook.gambarProduk
      : [targetBook.coverUrl].filter(Boolean),
    previewDokumen: targetBook.previewDokumen ?? null,
    discount: targetBook.discount ?? null,
  };
}

export function buildCreateBookInput(
  payload: ProductFormSubmitPayload,
  submissionId: string | null,
) {
  const { originalPrice, discountLabel, ...restPayload } = payload;
  return {
    ...restPayload,
    status: "published" as const,
    submissionId: submissionId ?? undefined,
    ...(typeof originalPrice === "number" && discountLabel
      ? { originalPrice, discountLabel }
      : {}),
  };
}
