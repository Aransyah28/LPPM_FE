"use client";

import { AdminFormField } from "@/components/admin/admin-form-field";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AffixInput } from "@/components/admin/affix-input";
import { DocumentPreviewDialog } from "@/components/admin/document-preview-dialog";
import { ProductDiscountBox } from "@/components/admin/product-form/product-discount-box";
import {
  ProductImagesSection,
  ProductPreviewSection,
} from "@/components/admin/product-form/product-media-sections";
import { ProductMetadataSection } from "@/components/admin/product-form/product-metadata-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionCard } from "@/components/ui/section-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useProductForm } from "@/hooks/admin/use-product-form";
import type {
  ProductFormInitialValues,
  ProductFormSubmitPayload,
} from "@/lib/admin/product-form";
import { formatRupiah } from "@/lib/format";
import type { Category, ProductStatus } from "@/lib/types";

export type { ProductFormInitialValues, ProductFormSubmitPayload };

interface ProductFormProps {
  mode: "create" | "edit";
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
  submitLabel: string;
  lastUpdated?: string;
  footerNote?: string;
  submissionPrice?: number;
  submissionCode?: string;
  categories: Category[];
  initialValues: ProductFormInitialValues;
  onSubmit: (payload: ProductFormSubmitPayload) => Promise<void>;
}

export function ProductForm({
  mode,
  title,
  description,
  backHref,
  backLabel,
  submitLabel,
  lastUpdated,
  footerNote,
  submissionPrice,
  submissionCode,
  categories,
  initialValues,
  onSubmit,
}: ProductFormProps) {
  const vm = useProductForm({ mode, initialValues, onSubmit });

  const dimensionFields = [
    {
      key: "berat" as const,
      label: "Berat (kg)",
      value: vm.dimensions.berat,
      step: "0.01",
      placeholder: "0.0",
      errMsg: "Berat wajib diisi.",
    },
    {
      key: "panjang" as const,
      label: "Panjang (cm)",
      value: vm.dimensions.panjang,
      step: "1",
      placeholder: "0",
      errMsg: "Panjang wajib diisi.",
    },
    {
      key: "lebar" as const,
      label: "Lebar (cm)",
      value: vm.dimensions.lebar,
      step: "1",
      placeholder: "0",
      errMsg: "Lebar wajib diisi.",
    },
    {
      key: "tinggi" as const,
      label: "Tinggi (cm)",
      value: vm.dimensions.tinggi,
      step: "1",
      placeholder: "0",
      errMsg: "Tinggi wajib diisi.",
    },
  ];

  return (
    <form onSubmit={vm.handleSubmit} className="space-y-6 pb-8">
      <AdminPageHeader
        title={title}
        description={description}
        backHref={backHref}
        backLabel={backLabel}
        actions={
          lastUpdated ? (
            <div className="text-right">
              <span className="block text-xs text-muted-foreground">
                Terakhir diubah
              </span>
              <span className="text-xs font-medium tabular-nums text-foreground">
                {lastUpdated}
              </span>
            </div>
          ) : undefined
        }
      />

      <SectionCard
        title="Informasi Produk"
        description={
          mode === "create"
            ? "Isi setiap kelompok informasi secara berurutan agar produk siap dipublikasikan."
            : "Perbarui setiap kelompok informasi sesuai kebutuhan katalog."
        }
        contentClassName="space-y-8"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold text-foreground">
              Informasi Dasar
            </h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Identitas utama yang tampil dan membantu pembeli mengenali produk.
            </p>
          </div>

          <div className="space-y-4 lg:col-span-8">
            <AdminFormField
              label="Judul Produk"
              required
              error={vm.errors.judul ? "Judul produk wajib diisi." : false}
            >
              <Input
                type="text"
                placeholder="Contoh: Transformasi Digital dalam Pengelolaan Perguruan Tinggi"
                value={vm.judul}
                onChange={(e) => {
                  vm.setJudul(e.target.value);
                  vm.clearError("judul");
                }}
                aria-invalid={Boolean(vm.errors.judul)}
              />
            </AdminFormField>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <AdminFormField
                label="Kategori"
                required
                error={
                  vm.errors.kategori ? "Kategori produk wajib dipilih." : false
                }
              >
                <Select
                  value={vm.kategori}
                  onValueChange={(val) => {
                    vm.setKategori(val ?? "");
                    vm.clearError("kategori");
                  }}
                >
                  <SelectTrigger
                    aria-invalid={Boolean(vm.errors.kategori)}
                    className="w-full"
                  >
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {vm.kategori &&
                      !categories.some((cat) => cat.nama === vm.kategori) && (
                        <SelectItem key={vm.kategori} value={vm.kategori}>
                          {vm.kategori}
                        </SelectItem>
                      )}
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.nama}>
                        {cat.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </AdminFormField>

              <AdminFormField
                label={
                  vm.discount.enabled ? "Harga Jual Setelah Diskon" : "Harga"
                }
                required
                error={vm.errors.harga ? "Harga produk wajib diisi." : false}
                helper={
                  mode === "create" && submissionPrice !== undefined ? (
                    <>
                      Usulan harga pengajuan
                      {submissionCode ? ` (${submissionCode})` : ""}:{" "}
                      <span className="font-medium tabular-nums text-foreground">
                        {formatRupiah(submissionPrice)}
                      </span>
                    </>
                  ) : undefined
                }
              >
                <AffixInput
                  prefix="Rp"
                  type="number"
                  min={0}
                  placeholder="0"
                  value={vm.harga}
                  onChange={(e) =>
                    vm.discount.onSellingPriceChange(e.target.value)
                  }
                  aria-invalid={Boolean(vm.errors.harga)}
                />
              </AdminFormField>
            </div>

            <ProductDiscountBox
              enabled={vm.discount.enabled}
              originalPrice={vm.discount.originalPrice}
              discountPercent={vm.discount.percent}
              hasOriginalPriceError={Boolean(vm.errors.originalPrice)}
              onToggle={vm.discount.onToggle}
              onOriginalPriceChange={vm.discount.onOriginalPriceChange}
              onDiscountPercentChange={vm.discount.onDiscountPercentChange}
            />

            <AdminFormField
              label="Deskripsi Produk"
              required
              error={
                vm.errors.deskripsi ? "Deskripsi produk wajib diisi." : false
              }
            >
              <Textarea
                placeholder="Tuliskan deskripsi lengkap mengenai buku, bab materi, atau keunggulan produk..."
                rows={4}
                value={vm.deskripsi}
                onChange={(e) => {
                  vm.setDeskripsi(e.target.value);
                  vm.clearError("deskripsi");
                }}
                aria-invalid={Boolean(vm.errors.deskripsi)}
                className="bg-background text-sm leading-6 text-foreground placeholder:text-muted-foreground"
              />
            </AdminFormField>
          </div>
        </div>

        <div className="border-t border-border" />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold text-foreground">
              Detail Penerbitan{mode === "edit" ? " & Status" : ""}
            </h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Data bibliografi{mode === "edit" ? " dan status publikasi" : ""}{" "}
              produk di katalog.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-8">
            <AdminFormField
              label="ISBN"
              required
              error={vm.errors.isbn ? "ISBN wajib diisi." : false}
            >
              <Input
                type="text"
                placeholder="Contoh: 978-623-93350-1-6"
                value={vm.isbn}
                onChange={(e) => {
                  vm.setIsbn(e.target.value);
                  vm.clearError("isbn");
                }}
                aria-invalid={Boolean(vm.errors.isbn)}
                className="tabular-nums"
              />
            </AdminFormField>

            <AdminFormField
              label="Tahun Terbit"
              required
              error={vm.errors.tahunTerbit ? "Tahun terbit wajib diisi." : false}
            >
              <Input
                type="text"
                placeholder="Contoh: 2025"
                value={vm.tahunTerbit}
                onChange={(e) => {
                  vm.setTahunTerbit(e.target.value);
                  vm.clearError("tahunTerbit");
                }}
                aria-invalid={Boolean(vm.errors.tahunTerbit)}
                className="tabular-nums"
              />
            </AdminFormField>

            {mode === "edit" && (
              <AdminFormField label="Status Publikasi">
                <Select
                  value={vm.status}
                  onValueChange={(val) =>
                    vm.setStatus((val as ProductStatus) ?? "published")
                  }
                >
                  <SelectTrigger className="w-full capitalize">
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </AdminFormField>
            )}
          </div>
        </div>

        <div className="border-t border-border" />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold text-foreground">
              Dimensi dan Pengiriman
            </h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Berat dan ukuran fisik produk untuk kebutuhan perhitungan pengiriman.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-8">
            {dimensionFields.map((dim) => (
              <AdminFormField
                key={dim.key}
                label={dim.label}
                required
                error={vm.errors[dim.key] ? dim.errMsg : false}
              >
                <Input
                  type="number"
                  step={dim.step}
                  placeholder={dim.placeholder}
                  value={dim.value}
                  onChange={(e) => vm.setDimensionField(dim.key, e.target.value)}
                  aria-invalid={Boolean(vm.errors[dim.key])}
                  className="tabular-nums"
                />
              </AdminFormField>
            ))}
          </div>
        </div>

        <div className="border-t border-border" />

        <ProductMetadataSection
          inputKataKunci={vm.metadata.inputKataKunci}
          setInputKataKunci={vm.metadata.setInputKataKunci}
          kataKunciList={vm.metadata.kataKunciList}
          onAddKataKunci={vm.metadata.onAddKataKunci}
          onRemoveKataKunci={vm.metadata.onRemoveKataKunci}
          penulisList={vm.metadata.penulisList}
          hasPenulisError={Boolean(vm.errors.penulis)}
          onAuthorChange={vm.metadata.onAuthorChange}
          onMoveAuthor={vm.metadata.onMoveAuthor}
          onRemoveAuthor={vm.metadata.onRemoveAuthor}
          onAddAuthor={vm.metadata.onAddAuthor}
        />
      </SectionCard>

      <ProductImagesSection
        mode={mode}
        uploading={vm.images.uploading}
        isDragging={vm.images.isDragging}
        setIsDragging={vm.images.setIsDragging}
        hasError={Boolean(vm.errors.gambarProduk)}
        gambarList={vm.images.list}
        primaryCoverIndex={vm.images.primaryCoverIndex}
        setPrimaryCoverIndex={vm.images.setPrimaryCoverIndex}
        onUploadFiles={vm.images.onUploadFiles}
        onRemoveImage={vm.images.onRemoveImage}
      />

      <ProductPreviewSection
        uploading={vm.previewDoc.uploading}
        isDragging={vm.previewDoc.isDragging}
        setIsDragging={vm.previewDoc.setIsDragging}
        hasError={Boolean(vm.errors.previewDokumen)}
        previewDokumen={vm.previewDoc.document}
        onUpload={vm.previewDoc.onUpload}
        onDownload={vm.previewDoc.onDownload}
        onOpenModal={() => vm.previewDoc.setIsModalOpen(true)}
        onRemoveDocument={() => vm.previewDoc.setDocument(null)}
      />

      <DocumentPreviewDialog
        open={vm.previewDoc.isModalOpen}
        onOpenChange={vm.previewDoc.setIsModalOpen}
        document={vm.previewDoc.document}
      />

      <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-xs">
        <span className="text-xs font-normal text-muted-foreground">
          {footerNote ??
            "Pastikan seluruh data bertanda bintang (*) sudah terisi dengan benar."}
        </span>
        <Button type="submit" disabled={vm.saving}>
          {vm.saving ? "Menyimpan..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
