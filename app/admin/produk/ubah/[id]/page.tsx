"use client";

import { use, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { toast } from "sonner";

import {
  ProductForm,
  type ProductFormInitialValues,
  type ProductFormSubmitPayload,
} from "@/components/admin/product-form";
import { EmptyStateCard } from "@/components/ui/empty-state-card";
import type { Book } from "@/lib/types";
import { updateBook, useAdminStore } from "@/stores/admin-store";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function UbahProdukPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const productId = decodeURIComponent(resolvedParams.id);
  const books = useAdminStore((state) => state.books);

  const targetBook = useMemo(
    () => books.find((b) => b.id === productId),
    [books, productId]
  );

  if (!targetBook) {
    return (
      <div className="space-y-6">
        <Link
          href="/admin/produk"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Katalog
        </Link>
        <EmptyStateCard
          icon={BookOpen}
          title="Produk tidak ditemukan"
          description={`Produk dengan ID "${productId}" tidak ditemukan di katalog.`}
          ctaLabel="Kembali ke Katalog"
          ctaHref="/admin/produk"
        />
      </div>
    );
  }

  return <UbahProdukInner key={targetBook.id} targetBook={targetBook} />;
}

function UbahProdukInner({ targetBook }: { targetBook: Book }) {
  const router = useRouter();
  const categories = useAdminStore((state) => state.categories);

  const initialValues: ProductFormInitialValues = {
    judul: targetBook.judul || "",
    kategori: targetBook.kategori || "",
    deskripsi: targetBook.deskripsi || "",
    isbn: targetBook.isbn || "",
    tahunTerbit: targetBook.tahunTerbit || "",
    harga: String(targetBook.harga ?? ""),
    status: targetBook.status || "published",
    berat: String(targetBook.berat ?? ""),
    panjang: String(targetBook.panjang ?? ""),
    lebar: String(targetBook.lebar ?? ""),
    tinggi: String(targetBook.tinggi ?? ""),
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
    router.push("/admin/produk");
  };

  return (
    <ProductForm
      key={targetBook.id}
      mode="edit"
      title="Ubah Produk"
      description="Periksa seluruh informasi produk, lakukan perubahan yang diperlukan, lalu simpan secara eksplisit."
      backHref="/admin/produk"
      backLabel="Kembali ke Katalog"
      submitLabel="Simpan Perubahan"
      lastUpdated={targetBook.terakhirDiubah || "—"}
      footerNote="Perubahan akan langsung diperbarui di etalase dan katalog."
      categories={categories}
      initialValues={initialValues}
      onSubmit={handleUpdate}
    />
  );
}
