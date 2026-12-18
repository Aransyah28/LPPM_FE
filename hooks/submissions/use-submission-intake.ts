"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import type { ApiResponse } from "@/lib/api";
import {
  fetchPublicCategories,
  submitPublicSubmission,
  validateSubmissionFields,
  validateSubmissionImageFiles,
  validateSubmissionPreviewFile,
  type PublicCategory,
  type QueuedSubmissionFile,
} from "@/lib/submissions";
import type { PublishSubmission } from "@/lib/types";

export function useSubmissionIntake() {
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
  const [queuedFiles, setQueuedFiles] = useState<QueuedSubmissionFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isPreviewDragging, setIsPreviewDragging] = useState(false);

  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<PublishSubmission | null>(null);

  const applyCategoriesResult = useCallback(
    (res: ApiResponse<PublicCategory[]>) => {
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
    const res = await fetchPublicCategories();
    applyCategoriesResult(res);
  }, [applyCategoriesResult]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetchPublicCategories(controller.signal).then((res) => {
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

  const handleRemoveKeyword = (tag: string) => {
    setKeywords((prev) => prev.filter((item) => item !== tag));
  };

  const handleAddAuthor = () => {
    setAuthors((prev) => [...prev, ""]);
  };

  const handleChangeAuthor = (index: number, value: string) => {
    setAuthors((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    clearError("authors");
  };

  const handleRemoveAuthor = (index: number) => {
    setAuthors((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSelectPreviewFile = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    const attachmentsTotal = queuedFiles.reduce((sum, item) => sum + item.file.size, 0);
    const validation = validateSubmissionPreviewFile(incoming[0], attachmentsTotal);
    if (!validation.ok) {
      toast.error(validation.error);
      return;
    }
    setPreviewFile(validation.file);
  };

  const handleAddFiles = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    const existingTotal =
      (previewFile?.size ?? 0) +
      queuedFiles.reduce((sum, item) => sum + item.file.size, 0);
    const { accepted, errors: fileErrors } = validateSubmissionImageFiles(
      Array.from(incoming),
      existingTotal,
    );
    for (const msg of fileErrors) {
      toast.error(msg);
    }
    if (accepted.length > 0) {
      setQueuedFiles((prev) => [...prev, ...accepted].slice(0, 15));
    }
  };

  const handleRemoveQueuedFile = (id: string) => {
    setQueuedFiles((prev) => prev.filter((item) => item.id !== id));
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

    const { cleanAuthors, errors: nextErrors } = validateSubmissionFields({
      judulKarya,
      kategori,
      deskripsi,
      authors,
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Lengkapi seluruh field wajib dengan benar sebelum mengirim.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitPublicSubmission({
        judulKarya,
        kategori,
        cleanAuthors,
        isbn,
        tahunTerbit,
        harga,
        deskripsi,
        keywords,
        previewFile,
        queuedFiles,
      });

      if (!res.ok || !res.data) {
        toast.error(res.message || "Gagal mengirim pengajuan publikasi.");
        return;
      }

      setSubmittedRecord(res.data);
      toast.success("Pengajuan publikasi berhasil dikirim!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Terjadi kesalahan saat mengunggah lampiran.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return {
    categories,
    loadingCategories,
    categoryLoadError,
    judulKarya,
    setJudulKarya,
    kategori,
    setKategori,
    isbn,
    setIsbn,
    tahunTerbit,
    setTahunTerbit,
    harga,
    setHarga,
    deskripsi,
    setDeskripsi,
    authors,
    keywordInput,
    setKeywordInput,
    keywords,
    previewFile,
    setPreviewFile,
    queuedFiles,
    isDragging,
    setIsDragging,
    isPreviewDragging,
    setIsPreviewDragging,
    errors,
    submitting,
    submittedRecord,
    clearError,
    handleRetryCategories,
    handleAddKeyword,
    handleRemoveKeyword,
    handleAddAuthor,
    handleChangeAuthor,
    handleRemoveAuthor,
    handleSelectPreviewFile,
    handleAddFiles,
    handleRemoveQueuedFile,
    resetForm,
    handleSubmit,
  };
}
