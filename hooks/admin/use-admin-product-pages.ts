"use client";

import { useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import {
  buildCreateBookInput,
  buildInitialValuesFromBook,
  buildInitialValuesFromSubmission,
  type ProductFormSubmitPayload,
} from "@/lib/admin/product-form";
import { addBook, updateBook, useAdminStore } from "@/stores/admin-store";

export function useCreateAdminProduct() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const submissionParam =
    searchParams.get("submission") || searchParams.get("fromSubmission");
  const categories = useAdminStore((state) => state.categories);
  const submissions = useAdminStore((state) => state.submissions);

  const prefillSubmission = useMemo(
    () =>
      submissionParam
        ? submissions.find(
            (item) =>
              item.id === submissionParam || item.kode === submissionParam,
          )
        : undefined,
    [submissionParam, submissions],
  );
  const submissionId = prefillSubmission?.id ?? submissionParam;

  useEffect(() => {
    if (prefillSubmission) {
      toast.info(
        `Form telah terisi otomatis dari pengajuan ${prefillSubmission.id}`,
      );
    }
  }, [prefillSubmission]);

  const initialValues = useMemo(
    () => buildInitialValuesFromSubmission(prefillSubmission),
    [prefillSubmission],
  );

  async function handleCreate(payload: ProductFormSubmitPayload) {
    const result = await addBook(buildCreateBookInput(payload, submissionId));
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(
      "Produk berhasil dibuat dan langsung dipublikasikan ke katalog!",
    );
    router.push("/admin/products");
  }

  return {
    formKey: prefillSubmission?.id ?? submissionId ?? "new",
    categories,
    prefillSubmission,
    initialValues,
    handleCreate,
  };
}

export function useEditAdminProduct(productId: string) {
  const router = useRouter();
  const books = useAdminStore((state) => state.books);
  const categories = useAdminStore((state) => state.categories);

  const targetBook = useMemo(
    () => books.find((b) => b.slug === productId || b.id === productId),
    [books, productId],
  );

  const initialValues = useMemo(
    () => (targetBook ? buildInitialValuesFromBook(targetBook) : null),
    [targetBook],
  );

  async function handleUpdate(payload: ProductFormSubmitPayload) {
    if (!targetBook) return;
    const result = await updateBook(targetBook.id, payload);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Perubahan produk berhasil disimpan!");
    router.push("/admin/products");
  }

  return {
    targetBook,
    categories,
    initialValues,
    handleUpdate,
  };
}
