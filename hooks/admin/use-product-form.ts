"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  buildProductSubmitPayload,
  calculateDiscountedSellingPrice,
  clampDiscountPercent,
  computeDiscountSummary,
  computeInitialDiscountState,
  filterValidProductImageFiles,
  parseNumericDigits,
  removeAuthorAt,
  reorderAuthorsList,
  validateProductFormInputs,
  validateProductPreviewFile,
  type ProductFormInitialValues,
  type ProductFormSubmitPayload,
} from "@/lib/admin/product-form";
import { downloadRemoteFile } from "@/lib/file";
import type { Book, ProductStatus } from "@/lib/types";
import {
  uploadAdminProductImages,
  uploadAdminProductPreview,
} from "@/stores/admin-store";

interface UseProductFormOptions {
  mode: "create" | "edit";
  initialValues: ProductFormInitialValues;
  onSubmit: (payload: ProductFormSubmitPayload) => Promise<void>;
}

export function useProductForm({
  mode,
  initialValues,
  onSubmit,
}: UseProductFormOptions) {
  const initialDiscount = computeInitialDiscountState(initialValues);

  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [isDraggingImages, setIsDraggingImages] = useState(false);
  const [uploadingPreviewDoc, setUploadingPreviewDoc] = useState(false);
  const [isDraggingPreviewDoc, setIsDraggingPreviewDoc] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  const [judul, setJudul] = useState(initialValues.judul);
  const [kategori, setKategori] = useState(initialValues.kategori);
  const [deskripsi, setDeskripsi] = useState(initialValues.deskripsi);
  const [isbn, setIsbn] = useState(initialValues.isbn);
  const [tahunTerbit, setTahunTerbit] = useState(initialValues.tahunTerbit);
  const [harga, setHarga] = useState(initialValues.harga);
  const [discountEnabled, setDiscountEnabled] = useState(
    initialDiscount.discountEnabled,
  );
  const [originalPrice, setOriginalPrice] = useState(
    initialDiscount.originalPrice,
  );
  const [discountPercent, setDiscountPercent] = useState(
    initialDiscount.discountPercent,
  );
  const [status, setStatus] = useState<ProductStatus>(initialValues.status);
  const [berat, setBerat] = useState(initialValues.berat);
  const [panjang, setPanjang] = useState(initialValues.panjang);
  const [lebar, setLebar] = useState(initialValues.lebar);
  const [tinggi, setTinggi] = useState(initialValues.tinggi);
  const [inputKataKunci, setInputKataKunci] = useState("");
  const [kataKunciList, setKataKunciList] = useState<string[]>(
    initialValues.kataKunci,
  );
  const [penulisList, setPenulisList] = useState<string[]>(
    initialValues.daftarPenulis.length > 0 ? initialValues.daftarPenulis : [""],
  );
  const [gambarList, setGambarList] = useState<string[]>(
    initialValues.gambarProduk,
  );
  const [previewDokumen, setPreviewDokumen] = useState<Book["previewDokumen"]>(
    initialValues.previewDokumen ?? null,
  );
  const [primaryCoverIndex, setPrimaryCoverIndex] = useState(0);
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  function clearError(field: string) {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: false }));
    }
  }

  function handleAddKataKunci() {
    const trimmed = inputKataKunci.trim();
    if (!trimmed) return;
    if (kataKunciList.includes(trimmed)) {
      toast.warning("Kata kunci sudah ada di daftar.");
      return;
    }
    setKataKunciList((prev) => [...prev, trimmed]);
    setInputKataKunci("");
  }

  function handleRemoveKataKunci(tag: string) {
    setKataKunciList((prev) => prev.filter((k) => k !== tag));
  }

  function handleAuthorChange(index: number, val: string) {
    setPenulisList((prev) => prev.map((item, idx) => (idx === index ? val : item)));
    clearError("penulis");
  }

  function handleMoveAuthor(index: number, direction: "up" | "down") {
    setPenulisList((prev) => reorderAuthorsList(prev, index, direction));
  }

  function handleRemoveAuthor(index: number) {
    setPenulisList((prev) => removeAuthorAt(prev, index));
  }

  function handleAddAuthor() {
    setPenulisList((prev) => [...prev, ""]);
  }

  const discountSummary = computeDiscountSummary(
    discountEnabled,
    harga,
    originalPrice,
    discountPercent,
  );

  function handleToggleDiscount(nextEnabled: boolean) {
    clearError("originalPrice");
    clearError("harga");

    if (nextEnabled) {
      const currentHarga = parseNumericDigits(harga);
      const baseOriginal =
        discountSummary.parsedOriginalPrice > 0
          ? discountSummary.parsedOriginalPrice
          : currentHarga;
      const pct = clampDiscountPercent(Number.parseInt(discountPercent, 10) || 10);

      setDiscountEnabled(true);
      setDiscountPercent(String(pct));

      if (baseOriginal > 0) {
        setOriginalPrice(String(baseOriginal));
        setHarga(String(calculateDiscountedSellingPrice(baseOriginal, pct)));
      }
      return;
    }

    if (
      discountSummary.parsedOriginalPrice > 0 &&
      discountSummary.parsedOriginalPrice > discountSummary.parsedSellingPrice
    ) {
      setHarga(String(discountSummary.parsedOriginalPrice));
    }
    setDiscountEnabled(false);
  }

  function handleOriginalPriceChange(rawValue: string) {
    setOriginalPrice(rawValue);
    clearError("originalPrice");

    const nextOriginal = parseNumericDigits(rawValue);
    const pct = Number.parseInt(discountPercent, 10);
    if (nextOriginal > 0 && Number.isFinite(pct) && pct >= 1 && pct <= 99) {
      setHarga(String(calculateDiscountedSellingPrice(nextOriginal, pct)));
      clearError("harga");
    }
  }

  function handleDiscountPercentChange(rawValue: string) {
    setDiscountPercent(rawValue);
    const pct = Number.parseInt(rawValue.replace(/\D/g, ""), 10);
    if (!Number.isFinite(pct)) return;

    if (discountSummary.parsedOriginalPrice > 0 && pct >= 1 && pct <= 99) {
      setHarga(
        String(
          calculateDiscountedSellingPrice(
            discountSummary.parsedOriginalPrice,
            pct,
          ),
        ),
      );
      clearError("harga");
    }
  }

  function handleSellingPriceChange(rawValue: string) {
    setHarga(rawValue);
    clearError("harga");

    if (!discountEnabled || discountSummary.parsedOriginalPrice <= 0) return;
    const nextSelling = Number.parseInt(rawValue.replace(/\D/g, ""), 10);
    if (
      Number.isFinite(nextSelling) &&
      nextSelling >= 0 &&
      nextSelling < discountSummary.parsedOriginalPrice
    ) {
      const pct = clampDiscountPercent(
        Math.round(
          ((discountSummary.parsedOriginalPrice - nextSelling) /
            discountSummary.parsedOriginalPrice) *
            100,
        ),
      );
      setDiscountPercent(String(pct));
    }
  }

  async function handleUploadFiles(incoming: FileList | null) {
    if (!incoming || incoming.length === 0 || uploadingImages) return;

    const { validFiles, errors: fileErrors } = filterValidProductImageFiles(
      Array.from(incoming),
    );
    fileErrors.forEach((msg) => toast.error(msg));
    if (validFiles.length === 0) return;

    setUploadingImages(true);
    try {
      const res = await uploadAdminProductImages(validFiles);
      if (!res.ok || res.urls.length === 0) {
        toast.error(res.message || "Gagal mengunggah gambar produk.");
        return;
      }
      setGambarList((prev) => [...prev, ...res.urls]);
      clearError("gambarProduk");
      toast.success(
        `${res.urls.length} gambar berhasil diunggah ke Supabase Storage.`,
      );
    } finally {
      setUploadingImages(false);
    }
  }

  function handleRemoveImage(index: number) {
    const updated = gambarList.filter((_, idx) => idx !== index);
    setGambarList(updated);
    if (primaryCoverIndex >= updated.length) {
      setPrimaryCoverIndex(0);
    }
  }

  async function handleUploadPreviewDocument(incoming: FileList | null) {
    if (!incoming || incoming.length === 0 || uploadingPreviewDoc) return;
    const validation = validateProductPreviewFile(incoming[0]);
    if (!validation.ok) {
      toast.error(validation.message);
      return;
    }

    setUploadingPreviewDoc(true);
    try {
      const res = await uploadAdminProductPreview(validation.file);
      if (!res.ok || !res.document) {
        toast.error(res.message || "Gagal mengunggah dokumen preview.");
        return;
      }
      setPreviewDokumen(res.document);
      clearError("previewDokumen");
      toast.success("Dokumen preview berhasil diunggah ke Supabase Storage.");
    } finally {
      setUploadingPreviewDoc(false);
    }
  }

  async function handleDownloadPreviewDocument() {
    if (!previewDokumen?.url) return;
    await downloadRemoteFile(
      previewDokumen.url,
      previewDokumen.nama || "dokumen-preview",
    );
  }

  function setDimensionField(
    key: "berat" | "panjang" | "lebar" | "tinggi",
    val: string,
  ) {
    if (key === "berat") setBerat(val);
    else if (key === "panjang") setPanjang(val);
    else if (key === "lebar") setLebar(val);
    else setTinggi(val);
    clearError(key);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;

    const validation = validateProductFormInputs({
      judul,
      kategori,
      deskripsi,
      isbn,
      tahunTerbit,
      harga,
      discountEnabled,
      originalPrice,
      berat,
      panjang,
      lebar,
      tinggi,
      penulisList,
      gambarList,
      previewDokumen,
    });

    if (!validation.isValid) {
      setErrors(validation.errors);
      toast.error(
        mode === "create"
          ? "Semua formulir wajib diisi sebelum menyimpan produk."
          : "Semua formulir wajib diisi sebelum menyimpan perubahan.",
      );
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const payload = buildProductSubmitPayload({
        judul,
        kategori,
        deskripsi,
        isbn,
        tahunTerbit,
        harga,
        status,
        berat,
        panjang,
        lebar,
        tinggi,
        kataKunciList,
        filteredAuthors: validation.filteredAuthors,
        gambarList,
        primaryCoverIndex,
        previewDokumen,
        discountEnabled,
        parsedOriginalPrice: discountSummary.parsedOriginalPrice,
        resolvedDiscountLabel: discountSummary.resolvedDiscountLabel,
      });
      await onSubmit(payload);
    } finally {
      setSaving(false);
    }
  }

  return {
    saving,
    errors,
    clearError,
    judul,
    setJudul,
    kategori,
    setKategori,
    deskripsi,
    setDeskripsi,
    isbn,
    setIsbn,
    tahunTerbit,
    setTahunTerbit,
    harga,
    status,
    setStatus,
    dimensions: { berat, panjang, lebar, tinggi },
    setDimensionField,
    discount: {
      enabled: discountEnabled,
      originalPrice,
      percent: discountPercent,
      onToggle: handleToggleDiscount,
      onOriginalPriceChange: handleOriginalPriceChange,
      onDiscountPercentChange: handleDiscountPercentChange,
      onSellingPriceChange: handleSellingPriceChange,
    },
    metadata: {
      inputKataKunci,
      setInputKataKunci,
      kataKunciList,
      onAddKataKunci: handleAddKataKunci,
      onRemoveKataKunci: handleRemoveKataKunci,
      penulisList,
      onAuthorChange: handleAuthorChange,
      onMoveAuthor: handleMoveAuthor,
      onRemoveAuthor: handleRemoveAuthor,
      onAddAuthor: handleAddAuthor,
    },
    images: {
      uploading: uploadingImages,
      isDragging: isDraggingImages,
      setIsDragging: setIsDraggingImages,
      list: gambarList,
      primaryCoverIndex,
      setPrimaryCoverIndex,
      onUploadFiles: handleUploadFiles,
      onRemoveImage: handleRemoveImage,
    },
    previewDoc: {
      uploading: uploadingPreviewDoc,
      isDragging: isDraggingPreviewDoc,
      setIsDragging: setIsDraggingPreviewDoc,
      document: previewDokumen,
      setDocument: setPreviewDokumen,
      isModalOpen: isPreviewModalOpen,
      setIsModalOpen: setIsPreviewModalOpen,
      onUpload: handleUploadPreviewDocument,
      onDownload: handleDownloadPreviewDocument,
    },
    handleSubmit,
  };
}
