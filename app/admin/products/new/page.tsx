"use client";

import { Suspense } from "react";

import { ProductForm } from "@/components/admin/product-form";
import { useCreateAdminProduct } from "@/hooks/admin/use-admin-product-pages";

function BuatProdukForm() {
  const vm = useCreateAdminProduct();

  return (
    <ProductForm
      key={vm.formKey}
      mode="create"
      title="Buat Produk"
      description="Lengkapi informasi dan aset untuk membuat serta memublikasikan produk baru."
      backHref="/admin/products"
      backLabel="Kembali"
      submitLabel="Simpan & Publikasikan"
      footerNote="Produk baru akan langsung dipublikasikan ke katalog."
      submissionPrice={vm.prefillSubmission?.harga}
      submissionCode={vm.prefillSubmission?.kode || vm.prefillSubmission?.id}
      categories={vm.categories}
      initialValues={vm.initialValues}
      onSubmit={vm.handleCreate}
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
