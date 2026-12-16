"use client";

import { use, useMemo } from "react";
import { useRouter } from "next/navigation";
import { BookOpen } from "lucide-react";
import { toast } from "sonner";

import { AdminPageHeader } from "@/components/admin/admin-page-header";

import {
  ProductForm,
  type ProductFormInitialValues,
  type ProductFormSubmitPayload,
} from "@/components/admin/product-form";
import { EmptyStateCard } from "@/components/ui/empty-state-card";
import { formatDimensionValue } from "@/lib/format";
import type { Book } from "@/lib/types";
import { updateBook, useAdminStore } from "@/stores/admin-store";

interface PageProps {
  params: Promise<{ slug?: string; id?: string }>;
}

export default function UbahProdukPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const productId = decodeURIComponent((resolvedParams.slug ?? resolvedParams.id) || "");
  const books = useAdminStore((state) => state.books);

  const targetBook = useMemo(
    () => books.find((b) => b.slug === productId || b.id === productId),
    [books, productId]
  );

  if (!targetBook) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Ubah Produk"
          backHref="/admin/products"
          backLabel="Kembali ke Katalog"
        />
        <EmptyStateCard
          icon={BookOpen}
          title="Produk tidak ditemukan"
          description={`Produk dengan ID "${productId}" tidak ditemukan di katalog.`}
          ctaLabel="Kembali ke Katalog"
          ctaHref="/admin/products"
        />
      </div>
    );
  }

  return <UbahProdukInner key={targetBook.id} targetBook={targetBook} />;
}

function UbahProdukInner({ targetBook }: { targetBook: Book }) {
  const router = useRouter();
  const categories = useAdminStore((state) => state.categories);
  const submissions = useAdminStore((state) => state.submissions);
  const linkedSubmission = targetBook.submissionId
    ? submissions.find((s) => s.id === targetBook.submissionId)
    : undefined;

  const initialValues: ProductFormInitialValues = {
    judul: targetBook.judul || "",
    kategori: targetBook.kategori || "",
    deskripsi: targetBook.deskripsi || "",
    isbn: targetBook.isbn || "",
    tahunTerbit: targetBook.tahunTerbit || "",
    harga: String(targetBook.harga ?? ""),
    stok: String(targetBook.stok ?? 0),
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
  };

  const handleUpdate = async (payload: ProductFormSubmitPayload) => {
    const result = await updateBook(targetBook.id, payload);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Perubahan produk berhasil disimpan!");
    router.push("/admin/products");
  };

  return (
    <ProductForm
      key={targetBook.id}
      mode="edit"
      title="Ubah Produk"
      description="Periksa seluruh informasi produk, lakukan perubahan yang diperlukan, lalu simpan secara eksplisit."
      backHref="/admin/products"
      backLabel="Kembali ke Katalog"
      submitLabel="Simpan Perubahan"
      lastUpdated={targetBook.terakhirDiubah || "—"}
      footerNote="Perubahan akan langsung diperbarui di etalase dan katalog."
      submissionPrice={linkedSubmission?.harga}
      submissionCode={linkedSubmission?.kode || linkedSubmission?.id}
      categories={categories}
      initialValues={initialValues}
      onSubmit={handleUpdate}
    />
  );
}
