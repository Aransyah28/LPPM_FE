"use client";

import { use } from "react";
import { BookOpen } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ProductForm } from "@/components/admin/product-form";
import { EmptyStateCard } from "@/components/ui/empty-state-card";
import { useEditAdminProduct } from "@/hooks/admin/use-admin-product-pages";

interface PageProps {
  params: Promise<{ slug?: string; id?: string }>;
}

export default function UbahProdukPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const productId = decodeURIComponent(
    (resolvedParams.slug ?? resolvedParams.id) || "",
  );
  const vm = useEditAdminProduct(productId);

  if (!vm.targetBook || !vm.initialValues) {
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

  return (
    <ProductForm
      key={vm.targetBook.id}
      mode="edit"
      title="Ubah Produk"
      description="Periksa seluruh informasi produk, lakukan perubahan yang diperlukan, lalu simpan secara eksplisit."
      backHref="/admin/products"
      backLabel="Kembali ke Katalog"
      submitLabel="Simpan Perubahan"
      lastUpdated={vm.targetBook.terakhirDiubah || "—"}
      footerNote="Perubahan akan langsung diperbarui di etalase dan katalog."
      categories={vm.categories}
      initialValues={vm.initialValues}
      onSubmit={vm.handleUpdate}
    />
  );
}
