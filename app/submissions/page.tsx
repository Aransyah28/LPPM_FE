"use client";

import { useRef } from "react";
import {
  BookOpen,
  Plus,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";

import { AdminFormField } from "@/components/admin/admin-form-field";
import { AffixInput } from "@/components/admin/affix-input";
import {
  FileAssetRow,
  PdfPreviewDropzone,
} from "@/components/admin/file-asset-row";
import { KeywordTagInput } from "@/components/admin/keyword-tag-input";
import { StoreLoading } from "@/components/shop/layout/store-loading";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useSubmissionIntake } from "@/hooks/submissions/use-submission-intake";
import { formatFileBytes } from "@/lib/file";
import { SubmissionSuccessView } from "./submission-success-view";

export default function SubmissionFormPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const intake = useSubmissionIntake();

  if (intake.submittedRecord) {
    return (
      <SubmissionSuccessView
        record={intake.submittedRecord}
        onReset={intake.resetForm}
      />
    );
  }

  return (
    <div className="min-h-screen bg-sidebar px-4 py-8 text-foreground md:px-8 md:py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="rounded-xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookOpen className="size-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold leading-7 tracking-tight text-foreground">
                Formulir Pengajuan Publikasi
              </h1>
              <p className="text-sm font-normal leading-5 text-muted-foreground">
                Lengkapi informasi karya dan unggah berkas naskah untuk diteruskan ke tim admin LPPM UPNVJ Press.
              </p>
            </div>
          </div>
        </header>

        <form onSubmit={intake.handleSubmit} className="space-y-6">
          <SectionCard
            title="Informasi Karya"
            description="Field bertanda * wajib diisi. Daftar kategori tersinkron langsung dengan katalog admin."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <AdminFormField
                label="Judul Karya"
                required
                className="md:col-span-2"
                labelClassName="block"
                error={
                  intake.errors.judulKarya
                    ? "Judul karya minimal 3 karakter."
                    : false
                }
              >
                <Input
                  placeholder="Contoh: Pengantar Hukum Digital"
                  value={intake.judulKarya}
                  onChange={(e) => {
                    intake.setJudulKarya(e.target.value);
                    intake.clearError("judulKarya");
                  }}
                  aria-invalid={Boolean(intake.errors.judulKarya)}
                />
              </AdminFormField>

              <AdminFormField
                label="Kategori"
                htmlFor={intake.loadingCategories ? undefined : "submission-category"}
                required
                labelClassName="block"
                labelAction={
                  intake.categoryLoadError ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => void intake.handleRetryCategories()}
                    >
                      <RefreshCw className="size-3" /> Muat ulang
                    </Button>
                  ) : undefined
                }
                error={intake.errors.kategori ? "Kategori wajib dipilih." : false}
              >
                {intake.loadingCategories ? (
                  <StoreLoading label="Memuat kategori pengajuan">
                    <Skeleton className="h-9 w-full" />
                  </StoreLoading>
                ) : (
                  <Select
                    value={intake.kategori}
                    disabled={intake.categories.length === 0}
                    onValueChange={(val) => {
                      intake.setKategori(val ?? "");
                      intake.clearError("kategori");
                    }}
                  >
                    <SelectTrigger
                      id="submission-category"
                      aria-invalid={Boolean(intake.errors.kategori)}
                      className="w-full"
                    >
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      {intake.categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.nama}>
                          {cat.nama}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {intake.categoryLoadError && (
                  <p className="text-xs font-medium text-destructive">{intake.categoryLoadError}</p>
                )}
              </AdminFormField>

              <AdminFormField
                label="Usulan Harga Pengajuan"
                labelClassName="block"
              >
                <AffixInput
                  prefix="Rp"
                  type="number"
                  min={0}
                  placeholder="Contoh: 145000"
                  value={intake.harga}
                  onChange={(e) => intake.setHarga(e.target.value)}
                />
              </AdminFormField>

              <AdminFormField label="ISBN" labelClassName="block">
                <Input
                  placeholder="Contoh: 978-602-1234-56-7"
                  value={intake.isbn}
                  onChange={(e) => intake.setIsbn(e.target.value)}
                  className="tabular-nums"
                />
              </AdminFormField>

              <AdminFormField label="Tahun Terbit" labelClassName="block">
                <Input
                  placeholder="Contoh: 2026"
                  maxLength={8}
                  value={intake.tahunTerbit}
                  onChange={(e) => intake.setTahunTerbit(e.target.value)}
                  className="tabular-nums"
                />
              </AdminFormField>

              <AdminFormField
                label="Deskripsi Karya"
                required
                className="md:col-span-2"
                labelClassName="block"
                error={
                  intake.errors.deskripsi
                    ? "Deskripsi karya wajib diisi."
                    : false
                }
              >
                <Textarea
                  rows={4}
                  placeholder="Tuliskan sinopsis atau ringkasan materi karya..."
                  value={intake.deskripsi}
                  onChange={(e) => {
                    intake.setDeskripsi(e.target.value);
                    intake.clearError("deskripsi");
                  }}
                  aria-invalid={Boolean(intake.errors.deskripsi)}
                  className="bg-background text-sm leading-6 text-foreground placeholder:text-muted-foreground"
                />
              </AdminFormField>
            </div>
          </SectionCard>

          <SectionCard
            title="Penulis & Kata Kunci"
            description="Tambahkan seluruh penulis yang berkontribusi serta kata kunci topik karya."
          >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-foreground">
                    Daftar Penulis <span className="text-destructive">*</span>
                  </label>
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={intake.handleAddAuthor}
                  >
                    <Plus className="size-3.5" /> Tambah Penulis
                  </Button>
                </div>

                <div className="space-y-2">
                  {intake.authors.map((author, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input
                        placeholder={`Nama Penulis ${idx + 1}`}
                        value={author}
                        onChange={(e) => intake.handleChangeAuthor(idx, e.target.value)}
                        aria-invalid={Boolean(intake.errors.authors && !author.trim())}
                        className="flex-1"
                      />
                      {intake.authors.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => intake.handleRemoveAuthor(idx)}
                          aria-label={`Hapus penulis ${idx + 1}`}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          Hapus
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
                {intake.errors.authors && (
                  <p className="text-xs font-medium text-destructive">
                    Minimal satu nama penulis wajib diisi.
                  </p>
                )}
              </div>

              <KeywordTagInput
                className="space-y-2.5"
                labelClassName="block"
                buttonClassName="shrink-0"
                inputValue={intake.keywordInput}
                onInputChange={intake.setKeywordInput}
                tags={intake.keywords}
                onAdd={intake.handleAddKeyword}
                onRemove={intake.handleRemoveKeyword}
                placeholder="Ketik kata kunci lalu tekan Enter"
                emptyMessage="Belum ada kata kunci ditambahkan."
              />
            </div>
          </SectionCard>

          <SectionCard
            title="Dokumen Preview & Gambar Produk"
            description="Unggah dokumen pratinjau (PDF) untuk pembaca publik serta gambar sampul atau foto pendukung produk."
          >
            <div className="space-y-6">
              <div className="space-y-2">
                <div>
                  <label className="block text-sm font-medium text-foreground">
                    Dokumen Preview
                  </label>
                  <p className="mt-1 text-xs font-normal leading-5 text-muted-foreground">
                    Pilih 1 berkas PDF pratinjau buku (mis. contoh halaman, daftar isi, atau cuplikan isi) yang akan ditampilkan kepada pembaca publik sebelum membeli.
                  </p>
                </div>

                {intake.previewFile ? (
                  <FileAssetRow
                    title={intake.previewFile.name}
                    meta={formatFileBytes(intake.previewFile.size)}
                    badgeLabel="Dokumen Preview"
                    containerClassName="bg-muted/30 px-4 py-3"
                    actions={
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => intake.setPreviewFile(null)}
                        aria-label={`Hapus dokumen preview ${intake.previewFile.name}`}
                      >
                        <X className="size-3.5" />
                        Hapus
                      </Button>
                    }
                  />
                ) : (
                  <PdfPreviewDropzone
                    isDragging={intake.isPreviewDragging}
                    onDragStateChange={intake.setIsPreviewDragging}
                    onSelectFiles={intake.handleSelectPreviewFile}
                    subtitle="Khusus format PDF (maks. 25 MB)"
                  />
                )}
              </div>

              <div className="space-y-2.5 border-t border-border pt-5">
                <div>
                  <label className="block text-sm font-medium text-foreground">
                    Gambar Produk
                  </label>
                  <p className="mt-1 text-xs font-normal leading-5 text-muted-foreground">
                    Tambahkan gambar sampul atau foto produk pendukung (bisa lebih dari satu gambar).
                  </p>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    intake.setIsDragging(true);
                  }}
                  onDragLeave={() => intake.setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    intake.setIsDragging(false);
                    intake.handleAddFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-7 text-center transition-colors ${
                    intake.isDragging
                      ? "border-primary bg-muted/60"
                      : "border-border bg-muted/30 hover:border-foreground/40 hover:bg-muted/50"
                  }`}
                >
                  <div className="flex size-10 items-center justify-center rounded-md bg-muted text-foreground">
                    <Upload className="size-5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">
                      Klik untuk memilih gambar atau seret ke area ini
                    </p>
                    <p className="text-xs font-normal text-muted-foreground">
                      Format JPG, PNG, atau WEBP (maks. 25 MB per file, maks. 15 berkas)
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      intake.handleAddFiles(e.target.files);
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                </div>

                {intake.queuedFiles.length > 0 && (
                  <div className="space-y-2">
                    {intake.queuedFiles.map(({ id, file }) => (
                      <FileAssetRow
                        key={id}
                        title={file.name}
                        meta={formatFileBytes(file.size)}
                        containerClassName="bg-card px-4 py-2.5"
                        actions={
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => intake.handleRemoveQueuedFile(id)}
                            aria-label={`Hapus ${file.name}`}
                          >
                            <X className="size-3.5" />
                            Hapus
                          </Button>
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </SectionCard>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-6 py-4 shadow-xs">
            <p className="text-xs font-normal text-muted-foreground">
              Setelah dikirim, pengajuan langsung diteruskan ke halaman Pengajuan Publish admin.
            </p>
            <Button type="submit" disabled={intake.submitting}>
              {intake.submitting ? "Mengirim Pengajuan..." : "Kirim Pengajuan Publikasi"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
