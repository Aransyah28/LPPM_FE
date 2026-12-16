"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import {
  ProductForm,
  type ProductFormInitialValues,
  type ProductFormSubmitPayload,
} from "@/components/admin/product-form";
import type { PublishSubmission } from "@/lib/types";
import { addBook, useAdminStore } from "@/stores/admin-store";

function BuatProdukInner({
  prefillSubmission,
  submissionId,
}: {
  prefillSubmission?: PublishSubmission;
  submissionId: string | null;
}) {
  const router = useRouter();
  const categories = useAdminStore((state) => state.categories);

  useEffect(() => {
    if (prefillSubmission) {
      toast.info(`Form telah terisi otomatis dari pengajuan ${prefillSubmission.id}`);
    }
  }, [prefillSubmission]);

  const initialValues: ProductFormInitialValues = {
    judul: prefillSubmission?.judulKarya || "",
    kategori: prefillSubmission?.kategori || "",
    deskripsi: prefillSubmission?.deskripsi || "",
    isbn: prefillSubmission?.isbn || "",
    tahunTerbit: prefillSubmission?.tahunTerbit || "",
    harga: prefillSubmission?.harga ? String(prefillSubmission.harga) : "",
    status: "draft",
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
    gambarProduk: [],
  };

  const handleCreate = async (payload: ProductFormSubmitPayload) => {
    const result = await addBook({
      ...payload,
      stok: 10,
      status: "draft",
      submissionId: submissionId ?? undefined,
    });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Produk berhasil disimpan dalam status Draft!");
    router.push("/admin/produk/draft");
  };

  return (
    <ProductForm
      key={prefillSubmission?.id ?? submissionId ?? "new"}
      mode="create"
      title="Buat Produk"
      description="Lengkapi informasi dan aset untuk membuat produk baru."
      backHref="/admin/produk"
      backLabel="Kembali"
      submitLabel="Simpan Produk"
      footerNote="Produk baru akan disimpan dalam status Draft terlebih dahulu."
      categories={categories}
      initialValues={initialValues}
      onSubmit={handleCreate}
    />
  );
}

function BuatProdukForm() {
  const searchParams = useSearchParams();
  const submissionId = searchParams.get("fromSubmission");
  const submissions = useAdminStore((state) => state.submissions);
  const prefillSubmission = submissionId
    ? submissions.find((item) => item.id === submissionId || item.kode === submissionId)
    : undefined;

  return (
    <BuatProdukInner
      key={prefillSubmission?.id ?? submissionId ?? "new"}
      prefillSubmission={prefillSubmission}
      submissionId={prefillSubmission?.id ?? submissionId}
    />
  );
}

export default function BuatProdukPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs font-medium text-slate-600">
          Memuat formulir produk...
        </div>
      }
    >
      <BuatProdukForm />
    </Suspense>
  );
}
