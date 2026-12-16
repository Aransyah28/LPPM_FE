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

  const prefillPreviewAsset = prefillSubmission?.aset?.find(
    (item) => Boolean(item.isPreview && item.url && /^https?:\/\//i.test(item.url)),
  );

  const initialValues: ProductFormInitialValues = {
    judul: prefillSubmission?.judulKarya || "",
    kategori: prefillSubmission?.kategori || "",
    deskripsi: prefillSubmission?.deskripsi || "",
    isbn: prefillSubmission?.isbn || "",
    tahunTerbit: prefillSubmission?.tahunTerbit || "",
    harga: prefillSubmission?.harga ? String(prefillSubmission.harga) : "",
    stok: "10",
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

  const handleCreate = async (payload: ProductFormSubmitPayload) => {
    const { originalPrice, discountLabel, ...restPayload } = payload;
    const result = await addBook({
      ...restPayload,
      status: "published",
      submissionId: submissionId ?? undefined,
      ...(typeof originalPrice === "number" && discountLabel
        ? { originalPrice, discountLabel }
        : {}),
    });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Produk berhasil dibuat dan langsung dipublikasikan ke katalog!");
    router.push("/admin/products");
  };

  return (
    <ProductForm
      key={prefillSubmission?.id ?? submissionId ?? "new"}
      mode="create"
      title="Buat Produk"
      description="Lengkapi informasi dan aset untuk membuat serta memublikasikan produk baru."
      backHref="/admin/products"
      backLabel="Kembali"
      submitLabel="Simpan & Publikasikan"
      footerNote="Produk baru akan langsung dipublikasikan ke katalog."
      submissionPrice={prefillSubmission?.harga}
      submissionCode={prefillSubmission?.kode || prefillSubmission?.id}
      categories={categories}
      initialValues={initialValues}
      onSubmit={handleCreate}
    />
  );
}

function BuatProdukForm() {
  const searchParams = useSearchParams();
  const submissionId = searchParams.get("submission") || searchParams.get("fromSubmission");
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
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm font-medium text-muted-foreground">
          Memuat formulir produk...
        </div>
      }
    >
      <BuatProdukForm />
    </Suspense>
  );
}
