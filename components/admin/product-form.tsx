"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Download, ExternalLink, Eye, FileText, Percent, Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { inferUploadMimeType } from "@/lib/file";
import { formatRupiah } from "@/lib/format";
import type { Book, Category, ProductStatus } from "@/lib/types";
import { uploadAdminProductImages, uploadAdminProductPreview } from "@/stores/admin-store";

export interface ProductFormInitialValues {
  judul: string;
  kategori: string;
  deskripsi: string;
  isbn: string;
  tahunTerbit: string;
  harga: string;
  stok: string;
  status: ProductStatus;
  berat: string;
  panjang: string;
  lebar: string;
  tinggi: string;
  kataKunci: string[];
  daftarPenulis: string[];
  gambarProduk: string[];
  previewDokumen?: Book["previewDokumen"];
  discount?: Book["discount"];
}

export interface ProductFormSubmitPayload {
  judul: string;
  penulis: string;
  harga: number;
  stok: number;
  kategori: string;
  deskripsi: string;
  isbn: string;
  tahunTerbit: string;
  status: ProductStatus;
  berat: number;
  panjang: number;
  lebar: number;
  tinggi: number;
  kataKunci: string[];
  daftarPenulis: string[];
  gambarProduk: string[];
  previewDokumen?: Book["previewDokumen"];
  originalPrice?: number | null;
  discountLabel?: string | null;
  coverUrl: string;
  terakhirDiubah: string;
}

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
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const previewDocInputRef = useRef<HTMLInputElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [isDraggingImages, setIsDraggingImages] = useState(false);
  const [uploadingPreviewDoc, setUploadingPreviewDoc] = useState(false);
  const [isDraggingPreviewDoc, setIsDraggingPreviewDoc] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [judul, setJudul] = useState(initialValues.judul);
  const [kategori, setKategori] = useState(initialValues.kategori);
  const [deskripsi, setDeskripsi] = useState(initialValues.deskripsi);
  const [isbn, setIsbn] = useState(initialValues.isbn);
  const [tahunTerbit, setTahunTerbit] = useState(initialValues.tahunTerbit);
  const initialOriginalPrice = initialValues.discount?.originalPrice;
  const initialHargaNum = Number(initialValues.harga || 0);
  const hasInitialDiscount = Boolean(
    initialOriginalPrice && initialOriginalPrice > initialHargaNum,
  );
  const initialDiscountPct =
    hasInitialDiscount && initialOriginalPrice
      ? Math.max(1, Math.min(99, Math.round(((initialOriginalPrice - initialHargaNum) / initialOriginalPrice) * 100)))
      : 10;

  const [harga, setHarga] = useState(initialValues.harga);
  const [discountEnabled, setDiscountEnabled] = useState(hasInitialDiscount);
  const [originalPrice, setOriginalPrice] = useState(
    hasInitialDiscount && initialOriginalPrice ? String(initialOriginalPrice) : "",
  );
  const [discountPercent, setDiscountPercent] = useState(
    hasInitialDiscount ? String(initialDiscountPct) : "10",
  );
  const [stok, setStok] = useState(initialValues.stok);
  const [status, setStatus] = useState<ProductStatus>(initialValues.status);
  const [berat, setBerat] = useState(initialValues.berat);
  const [panjang, setPanjang] = useState(initialValues.panjang);
  const [lebar, setLebar] = useState(initialValues.lebar);
  const [tinggi, setTinggi] = useState(initialValues.tinggi);
  const [inputKataKunci, setInputKataKunci] = useState("");
  const [kataKunciList, setKataKunciList] = useState<string[]>(initialValues.kataKunci);
  const [penulisList, setPenulisList] = useState<string[]>(
    initialValues.daftarPenulis.length > 0 ? initialValues.daftarPenulis : [""]
  );
  const [gambarList, setGambarList] = useState<string[]>(initialValues.gambarProduk);
  const [previewDokumen, setPreviewDokumen] = useState<Book["previewDokumen"]>(
    initialValues.previewDokumen ?? null
  );
  const [primaryCoverIndex, setPrimaryCoverIndex] = useState(0);
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: false }));
    }
  };

  const handleAddKataKunci = () => {
    const trimmed = inputKataKunci.trim();
    if (!trimmed) return;
    if (kataKunciList.includes(trimmed)) {
      toast.warning("Kata kunci sudah ada di daftar.");
      return;
    }
    setKataKunciList((prev) => [...prev, trimmed]);
    setInputKataKunci("");
  };

  const handleAuthorChange = (index: number, val: string) => {
    setPenulisList((prev) => prev.map((item, idx) => (idx === index ? val : item)));
  };

  const handleMoveAuthor = (index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= penulisList.length) return;
    setPenulisList((prev) => {
      const updated = [...prev];
      [updated[index], updated[targetIdx]] = [updated[targetIdx], updated[index]];
      return updated;
    });
  };

  const handleRemoveAuthor = (index: number) => {
    if (penulisList.length <= 1) {
      setPenulisList([""]);
      return;
    }
    setPenulisList((prev) => prev.filter((_, i) => i !== index));
  };

  const parsedSellingPrice = Number.parseInt(harga.replace(/\D/g, ""), 10) || 0;
  const parsedOriginalPrice = Number.parseInt(originalPrice.replace(/\D/g, ""), 10) || 0;
  const isDiscountPreviewValid =
    discountEnabled && parsedOriginalPrice > parsedSellingPrice && parsedSellingPrice >= 0;
  const computedDiscountPercent = isDiscountPreviewValid
    ? Math.max(
        1,
        Math.min(
          99,
          Math.round(((parsedOriginalPrice - parsedSellingPrice) / parsedOriginalPrice) * 100),
        ),
      )
    : Math.max(1, Math.min(99, Number.parseInt(discountPercent, 10) || 10));
  const resolvedDiscountLabel = `Diskon ${computedDiscountPercent}%`;

  const handleToggleDiscount = (nextEnabled: boolean) => {
    clearError("originalPrice");
    clearError("harga");

    if (nextEnabled) {
      const currentHarga = Number.parseInt(harga.replace(/\D/g, ""), 10) || 0;
      const baseOriginal =
        parsedOriginalPrice > 0 ? parsedOriginalPrice : currentHarga;
      const pct = Math.max(1, Math.min(99, Number.parseInt(discountPercent, 10) || 10));

      setDiscountEnabled(true);
      setDiscountPercent(String(pct));

      if (baseOriginal > 0) {
        setOriginalPrice(String(baseOriginal));
        const discountedHarga = Math.max(0, Math.round(baseOriginal * (1 - pct / 100)));
        setHarga(String(discountedHarga));
      }
      return;
    }

    if (parsedOriginalPrice > 0 && parsedOriginalPrice > parsedSellingPrice) {
      setHarga(String(parsedOriginalPrice));
    }
    setDiscountEnabled(false);
  };

  const handleOriginalPriceChange = (rawValue: string) => {
    setOriginalPrice(rawValue);
    clearError("originalPrice");

    const nextOriginal = Number.parseInt(rawValue.replace(/\D/g, ""), 10) || 0;
    const pct = Number.parseInt(discountPercent, 10);
    if (nextOriginal > 0 && Number.isFinite(pct) && pct >= 1 && pct <= 99) {
      setHarga(String(Math.max(0, Math.round(nextOriginal * (1 - pct / 100)))));
      clearError("harga");
    }
  };

  const handleDiscountPercentChange = (rawValue: string) => {
    setDiscountPercent(rawValue);
    const pct = Number.parseInt(rawValue.replace(/\D/g, ""), 10);
    if (!Number.isFinite(pct)) return;

    const clamped = Math.max(1, Math.min(99, pct));
    if (parsedOriginalPrice > 0 && pct >= 1 && pct <= 99) {
      setHarga(String(Math.max(0, Math.round(parsedOriginalPrice * (1 - clamped / 100)))));
      clearError("harga");
    }
  };

  const handleSellingPriceChange = (rawValue: string) => {
    setHarga(rawValue);
    clearError("harga");

    if (!discountEnabled || parsedOriginalPrice <= 0) return;
    const nextSelling = Number.parseInt(rawValue.replace(/\D/g, ""), 10);
    if (Number.isFinite(nextSelling) && nextSelling >= 0 && nextSelling < parsedOriginalPrice) {
      const pct = Math.max(
        1,
        Math.min(99, Math.round(((parsedOriginalPrice - nextSelling) / parsedOriginalPrice) * 100)),
      );
      setDiscountPercent(String(pct));
    }
  };

  const handleUploadFiles = async (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0 || uploadingImages) return;

    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    const maxBytes = 5 * 1024 * 1024;
    const validFiles: File[] = [];

    for (const file of Array.from(incoming)) {
      const mimeType = inferUploadMimeType(file);
      if (!allowedTypes.has(mimeType)) {
        toast.error(`Format "${file.name}" tidak didukung. Gunakan JPG, PNG, atau WEBP.`);
        continue;
      }
      if (file.size > maxBytes) {
        toast.error(`Ukuran "${file.name}" melebihi batas 5 MB per gambar.`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    setUploadingImages(true);
    try {
      const res = await uploadAdminProductImages(validFiles.slice(0, 10));
      if (!res.ok || res.urls.length === 0) {
        toast.error(res.message || "Gagal mengunggah gambar produk.");
        return;
      }
      setGambarList((prev) => [...prev, ...res.urls]);
      clearError("gambarProduk");
      toast.success(`${res.urls.length} gambar berhasil diunggah ke Supabase Storage.`);
    } finally {
      setUploadingImages(false);
    }
  };

  const handleUploadPreviewDocument = async (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0 || uploadingPreviewDoc) return;
    const file = incoming[0];
    const mimeType = inferUploadMimeType(file).toLowerCase();
    if (mimeType !== "application/pdf") {
      toast.error("Format dokumen preview wajib PDF.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("Ukuran dokumen preview melebihi batas 25 MB.");
      return;
    }

    setUploadingPreviewDoc(true);
    try {
      const res = await uploadAdminProductPreview(file);
      if (!res.ok || !res.document) {
        toast.error(res.message || "Gagal mengunggah dokumen preview.");
        return;
      }
      setPreviewDokumen(res.document);
      clearError("previewDokumen");
      toast.success("Dokumen preview berhasil diunggah ke Supabase Storage.");
    } finally {
      setUploadingPreviewDoc(false);
    }
  };

  const handleDownloadPreviewDocument = async () => {
    if (!previewDokumen?.url) return;
    try {
      const response = await fetch(previewDokumen.url);
      if (!response.ok) throw new Error("download failed");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = previewDokumen.nama || "dokumen-preview";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      const anchor = document.createElement("a");
      anchor.href = previewDokumen.url;
      anchor.download = previewDokumen.nama || "dokumen-preview";
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const newErrors: Record<string, boolean> = {};
    if (!judul.trim()) newErrors.judul = true;
    if (!kategori) newErrors.kategori = true;
    if (!deskripsi.trim()) newErrors.deskripsi = true;
    if (!isbn.trim()) newErrors.isbn = true;
    if (!tahunTerbit.trim()) newErrors.tahunTerbit = true;
    if (!harga.trim()) newErrors.harga = true;
    if (discountEnabled) {
      const hargaCheck = Number.parseInt(harga.replace(/\D/g, ""), 10) || 0;
      const origCheck = Number.parseInt(originalPrice.replace(/\D/g, ""), 10) || 0;
      if (origCheck <= hargaCheck) newErrors.originalPrice = true;
    }
    if (stok.trim() === "" || Number.isNaN(Number(stok)) || Number(stok) < 0) newErrors.stok = true;
    if (!berat.trim()) newErrors.berat = true;
    if (!panjang.trim()) newErrors.panjang = true;
    if (!lebar.trim()) newErrors.lebar = true;
    if (!tinggi.trim()) newErrors.tinggi = true;

    const filteredAuthors = penulisList.map((p) => p.trim()).filter(Boolean);
    if (filteredAuthors.length === 0) newErrors.penulis = true;
    if (gambarList.length === 0) newErrors.gambarProduk = true;
    if (!previewDokumen?.url) newErrors.previewDokumen = true;

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error(
        mode === "create"
          ? "Semua formulir wajib diisi sebelum menyimpan produk."
          : "Semua formulir wajib diisi sebelum menyimpan perubahan."
      );
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      const hargaNum = parseInt(harga.replace(/\D/g, ""), 10) || 0;
      const stokNum = Math.max(0, parseInt(stok, 10) || 0);
      const primaryAuthor = filteredAuthors[0] || "Admin LPPM";
      const coverUrl =
        gambarList[primaryCoverIndex] ||
        gambarList[0] ||
        "";
      const orderedImages = coverUrl
        ? [coverUrl, ...gambarList.filter((_, idx) => idx !== primaryCoverIndex)]
        : [];

      await onSubmit({
        judul: judul.trim(),
        penulis: primaryAuthor,
        harga: hargaNum,
        stok: stokNum,
        kategori: kategori || "Umum",
        deskripsi: deskripsi.trim(),
        isbn: isbn.trim(),
        tahunTerbit: tahunTerbit.trim(),
        status,
        berat: parseFloat(berat) || 0,
        panjang: parseFloat(panjang) || 0,
        lebar: parseFloat(lebar) || 0,
        tinggi: parseFloat(tinggi) || 0,
        kataKunci: kataKunciList,
        daftarPenulis: filteredAuthors,
        gambarProduk: orderedImages,
        previewDokumen: previewDokumen ?? null,
        originalPrice: discountEnabled ? parsedOriginalPrice : null,
        discountLabel: discountEnabled ? resolvedDiscountLabel : null,
        coverUrl,
        terakhirDiubah: new Intl.DateTimeFormat("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }).format(new Date()),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-8">
      <AdminPageHeader
        title={title}
        description={description}
        backHref={backHref}
        backLabel={backLabel}
        actions={
          lastUpdated ? (
            <div className="text-right">
              <span className="block text-xs text-muted-foreground">Terakhir diubah</span>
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
        {/* Sub 1: Informasi Dasar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold text-foreground">Informasi Dasar</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Identitas utama yang tampil dan membantu pembeli mengenali produk.
            </p>
          </div>

          <div className="space-y-4 lg:col-span-8">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Judul Produk <span className="text-destructive">*</span>
              </label>
              <Input
                type="text"
                placeholder="Contoh: Transformasi Digital dalam Pengelolaan Perguruan Tinggi"
                value={judul}
                onChange={(e) => {
                  setJudul(e.target.value);
                  clearError("judul");
                }}
                aria-invalid={Boolean(errors.judul)}
              />
              {errors.judul && (
                <p className="text-xs font-medium text-destructive">Judul produk wajib diisi.</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Kategori <span className="text-destructive">*</span>
                </label>
                <Select
                  value={kategori}
                  onValueChange={(val) => {
                    setKategori(val ?? "");
                    clearError("kategori");
                  }}
                >
                  <SelectTrigger
                    aria-invalid={Boolean(errors.kategori)}
                    className="w-full"
                  >
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {kategori && !categories.some((cat) => cat.nama === kategori) && (
                      <SelectItem key={kategori} value={kategori}>
                        {kategori}
                      </SelectItem>
                    )}
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.nama}>
                        {cat.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.kategori && (
                  <p className="text-xs font-medium text-destructive">
                    Kategori produk wajib dipilih.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  {discountEnabled ? "Harga Jual Setelah Diskon" : "Harga"}{" "}
                  <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <span
                    className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium ${
                      harga.trim() ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    Rp
                  </span>
                  <Input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={harga}
                    onChange={(e) => handleSellingPriceChange(e.target.value)}
                    aria-invalid={Boolean(errors.harga)}
                    className="pl-9 tabular-nums"
                  />
                </div>
                {errors.harga && (
                  <p className="text-xs font-medium text-destructive">Harga produk wajib diisi.</p>
                )}
                {mode === "create" && submissionPrice !== undefined && (
                  <p className="text-xs font-normal text-muted-foreground">
                    Usulan harga pengajuan{submissionCode ? ` (${submissionCode})` : ""}:{" "}
                    <span className="font-medium tabular-nums text-foreground">
                      {formatRupiah(submissionPrice)}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* Pengaturan Diskon Produk */}
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                    <Percent className="size-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">Diskon Produk</p>
                    <p className="text-xs font-normal leading-5 text-muted-foreground">
                      Aktifkan harga promo dengan persentase potongan dari harga normal.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={discountEnabled}
                  aria-label="Aktifkan diskon produk"
                  onClick={() => handleToggleDiscount(!discountEnabled)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    discountEnabled ? "bg-primary" : "bg-input"
                  }`}
                >
                  <span
                    className={`pointer-events-none block size-4 rounded-full bg-background shadow-xs transition-transform ${
                      discountEnabled ? "translate-x-4" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>

              {discountEnabled && (
                <div className="mt-4 border-t border-border pt-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        Harga Sebelum Diskon <span className="text-destructive">*</span>
                      </label>
                      <div className="relative">
                        <span
                          className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium ${
                            originalPrice.trim() ? "text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          Rp
                        </span>
                        <Input
                          type="number"
                          min={0}
                          placeholder="Contoh: 150000"
                          value={originalPrice}
                          onChange={(e) => handleOriginalPriceChange(e.target.value)}
                          aria-invalid={Boolean(errors.originalPrice)}
                          className="pl-9 tabular-nums"
                        />
                      </div>
                      {errors.originalPrice && (
                        <p className="text-xs font-medium text-destructive">
                          Harus lebih besar dari harga jual setelah diskon.
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">
                        Persentase Diskon (%)
                      </label>
                      <div className="relative">
                        <Input
                          type="number"
                          min={1}
                          max={99}
                          placeholder="10"
                          value={discountPercent}
                          onChange={(e) => handleDiscountPercentChange(e.target.value)}
                          className="pr-8 tabular-nums"
                        />
                        <span
                          className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium ${
                            discountPercent.trim() ? "text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          %
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Deskripsi Produk <span className="text-destructive">*</span>
              </label>
              <Textarea
                placeholder="Tuliskan deskripsi lengkap mengenai buku, bab materi, atau keunggulan produk..."
                rows={4}
                value={deskripsi}
                onChange={(e) => {
                  setDeskripsi(e.target.value);
                  clearError("deskripsi");
                }}
                aria-invalid={Boolean(errors.deskripsi)}
                className="bg-background text-sm leading-6 text-foreground placeholder:text-muted-foreground"
              />
              {errors.deskripsi && (
                <p className="text-xs font-medium text-destructive">
                  Deskripsi produk wajib diisi.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-border" />

        {/* Sub 2: Detail Penerbitan */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold text-foreground">
              Detail Penerbitan{mode === "edit" ? " & Status" : ""}
            </h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Data bibliografi{mode === "edit" ? " dan status publikasi" : ""} produk di katalog.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-8">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                ISBN <span className="text-destructive">*</span>
              </label>
              <Input
                type="text"
                placeholder="Contoh: 978-623-93350-1-6"
                value={isbn}
                onChange={(e) => {
                  setIsbn(e.target.value);
                  clearError("isbn");
                }}
                aria-invalid={Boolean(errors.isbn)}
                className="tabular-nums"
              />
              {errors.isbn && (
                <p className="text-xs font-medium text-destructive">ISBN wajib diisi.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Tahun Terbit <span className="text-destructive">*</span>
              </label>
              <Input
                type="text"
                placeholder="Contoh: 2025"
                value={tahunTerbit}
                onChange={(e) => {
                  setTahunTerbit(e.target.value);
                  clearError("tahunTerbit");
                }}
                aria-invalid={Boolean(errors.tahunTerbit)}
                className="tabular-nums"
              />
              {errors.tahunTerbit && (
                <p className="text-xs font-medium text-destructive">Tahun terbit wajib diisi.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Stok <span className="text-destructive">*</span>
              </label>
              <Input
                type="number"
                min={0}
                step={1}
                placeholder="10"
                value={stok}
                onChange={(e) => {
                  setStok(e.target.value);
                  clearError("stok");
                }}
                aria-invalid={Boolean(errors.stok)}
                className="tabular-nums"
              />
              {errors.stok ? (
                <p className="text-xs font-medium text-destructive">
                  Stok wajib diisi (minimal 0).
                </p>
              ) : mode === "create" ? (
                <p className="text-xs font-normal text-muted-foreground">
                  Nilai default saat membuat produk baru adalah 10 unit.
                </p>
              ) : null}
            </div>

            {mode === "edit" && (
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Status Publikasi</label>
                <Select
                  value={status}
                  onValueChange={(val) => setStatus((val as ProductStatus) ?? "published")}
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
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-border" />

        {/* Sub 3: Dimensi dan Pengiriman */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold text-foreground">Dimensi dan Pengiriman</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Berat dan ukuran fisik produk untuk kebutuhan perhitungan pengiriman.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-8">
            {[
              { key: "berat", label: "Berat (kg)", value: berat, setter: setBerat, step: "0.01", placeholder: "0.0", errMsg: "Berat wajib diisi." },
              { key: "panjang", label: "Panjang (cm)", value: panjang, setter: setPanjang, step: "1", placeholder: "0", errMsg: "Panjang wajib diisi." },
              { key: "lebar", label: "Lebar (cm)", value: lebar, setter: setLebar, step: "1", placeholder: "0", errMsg: "Lebar wajib diisi." },
              { key: "tinggi", label: "Tinggi (cm)", value: tinggi, setter: setTinggi, step: "1", placeholder: "0", errMsg: "Tinggi wajib diisi." },
            ].map((dim) => (
              <div key={dim.key} className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  {dim.label} <span className="text-destructive">*</span>
                </label>
                <Input
                  type="number"
                  step={dim.step}
                  placeholder={dim.placeholder}
                  value={dim.value}
                  onChange={(e) => {
                    dim.setter(e.target.value);
                    clearError(dim.key);
                  }}
                  aria-invalid={Boolean(errors[dim.key])}
                  className="tabular-nums"
                />
                {errors[dim.key] && (
                  <p className="text-xs font-medium text-destructive">{dim.errMsg}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-border" />

        {/* Sub 4: Metadata Produk */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold text-foreground">Metadata Produk</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Tambahkan kata kunci dan daftar penulis untuk mempermudah pencarian serta atribusi.
            </p>
          </div>

          <div className="space-y-6 lg:col-span-8">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Kata Kunci</label>
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Tulis kata kunci"
                  value={inputKataKunci}
                  onChange={(e) => setInputKataKunci(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddKataKunci();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddKataKunci}
                >
                  Tambah
                </Button>
              </div>

              {kataKunciList.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {kataKunciList.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() =>
                          setKataKunciList((prev) => prev.filter((k) => k !== tag))
                        }
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Hapus kata kunci ${tag}`}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Daftar Penulis <span className="text-destructive">*</span>
              </label>
              <div className="space-y-2">
                {penulisList.map((penulis, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums text-foreground">
                      {idx + 1}
                    </span>
                    <Input
                      type="text"
                      placeholder="Nama penulis"
                      value={penulis}
                      onChange={(e) => {
                        handleAuthorChange(idx, e.target.value);
                        clearError("penulis");
                      }}
                      aria-invalid={Boolean(errors.penulis && !penulis.trim())}
                      className="flex-1"
                    />
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleMoveAuthor(idx, "up")}
                        disabled={idx === 0}
                        aria-label="Naikkan urutan penulis"
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleMoveAuthor(idx, "down")}
                        disabled={idx === penulisList.length - 1}
                        aria-label="Turunkan urutan penulis"
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveAuthor(idx)}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        Hapus
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPenulisList((prev) => [...prev, ""])}
                  className="w-full border-dashed"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Tambah Penulis</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Section 2: Gambar Produk */}
      <SectionCard
        title={
          <>
            Gambar Produk <span className="text-destructive">*</span>
          </>
        }
        description={
          mode === "create"
            ? "Unggah minimal satu gambar untuk pratinjau produk di katalog."
            : "Kelola gambar dan pilih sampul utama produk (minimal 1 gambar)."
        }
        headerAction={
          <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium tabular-nums text-foreground">
            {gambarList.length} gambar
          </span>
        }
        contentClassName="space-y-4"
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingImages(true);
          }}
          onDragLeave={() => setIsDraggingImages(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingImages(false);
            void handleUploadFiles(e.dataTransfer.files);
          }}
          onClick={() => {
            if (!uploadingImages) imageInputRef.current?.click();
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !uploadingImages) {
              e.preventDefault();
              imageInputRef.current?.click();
            }
          }}
          className={`flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center transition-colors ${
            errors.gambarProduk
              ? "border-destructive bg-destructive/5"
              : isDraggingImages
                ? "border-primary bg-muted/60"
                : "border-border bg-muted/30 hover:border-foreground/40 hover:bg-muted/50"
          }`}
        >
          <Upload className="mb-2 size-5 text-muted-foreground" aria-hidden="true" />
          <span className="text-sm font-medium text-foreground">
            {uploadingImages
              ? "Mengunggah gambar ke Supabase Storage..."
              : mode === "create"
                ? "Pilih atau Seret Beberapa Gambar"
                : "Tambah atau Seret Beberapa Gambar"}
          </span>
          <p className="mt-1 text-xs text-muted-foreground">
            JPG, PNG, atau WEBP — maksimum 5 MB per gambar (disimpan ke Supabase Storage)
          </p>
          <input
            ref={imageInputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp"
            onChange={(e) => {
              void handleUploadFiles(e.target.files);
              e.target.value = "";
            }}
            className="hidden"
          />
        </div>

        {errors.gambarProduk && gambarList.length === 0 && (
          <p className="text-xs font-medium text-destructive">
            Minimal satu gambar produk wajib diunggah.
          </p>
        )}

        {gambarList.length > 0 && (
          <div className="grid grid-cols-2 gap-4 pt-2 lg:grid-cols-4">
            {gambarList.map((src, i) => (
              <div
                key={`${src}-${i}`}
                className="group relative flex flex-col space-y-2 rounded-lg border border-border bg-muted/30 p-2.5"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="Preview" className="h-full w-full object-cover" />
                  {primaryCoverIndex === i && (
                    <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground shadow-xs">
                      Sampul Utama
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const updated = gambarList.filter((_, idx) => idx !== i);
                      setGambarList(updated);
                      if (primaryCoverIndex >= updated.length) {
                        setPrimaryCoverIndex(0);
                      }
                    }}
                    className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-md bg-black/65 text-white opacity-0 transition-opacity hover:bg-destructive group-hover:opacity-100"
                    aria-label="Hapus gambar"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <span className="truncate font-medium text-foreground">
                    {i === 0 ? "Sampul utama.jpg" : `Pratinjau-${i + 1}.jpg`}
                  </span>
                  {primaryCoverIndex !== i && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => setPrimaryCoverIndex(i)}
                    >
                      Jadikan Utama
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Section 3: Dokumen Preview */}
      <SectionCard
        title={
          <>
            Dokumen Preview <span className="text-destructive">*</span>
          </>
        }
        description="Unggah 1 berkas PDF pratinjau buku (contoh halaman, daftar isi, atau cuplikan isi) yang akan ditampilkan ke pembeli publik."
        contentClassName="space-y-4"
      >
        {previewDokumen ? (
          <div className="overflow-hidden rounded-lg border border-border bg-muted/20">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-card px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                  <FileText className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium leading-5 text-foreground">
                    {previewDokumen.nama}
                  </p>
                  <p className="text-xs font-normal leading-4 text-muted-foreground">
                    {previewDokumen.tipe} · {previewDokumen.ukuran}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {["PDF", "JPG", "JPEG", "PNG", "WEBP"].includes(
                  previewDokumen.tipe.toUpperCase()
                ) && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsPreviewModalOpen(true)}
                  >
                    <Eye className="size-3.5" />
                    Preview
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleDownloadPreviewDocument()}
                >
                  <Download className="size-3.5" />
                  Unduh
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setPreviewDokumen(null)}
                >
                  <X className="size-3.5" />
                  Hapus
                </Button>
              </div>
            </div>

            {["JPG", "JPEG", "PNG", "WEBP"].includes(previewDokumen.tipe.toUpperCase()) && (
              <div className="flex items-center justify-center border-t border-border p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewDokumen.url}
                  alt={previewDokumen.nama}
                  className="h-auto max-h-[340px] w-auto max-w-full rounded-md border border-border bg-background object-contain"
                />
              </div>
            )}
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingPreviewDoc(true);
            }}
            onDragLeave={() => setIsDraggingPreviewDoc(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingPreviewDoc(false);
              void handleUploadPreviewDocument(e.dataTransfer.files);
            }}
            onClick={() => {
              if (!uploadingPreviewDoc) previewDocInputRef.current?.click();
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !uploadingPreviewDoc) {
                e.preventDefault();
                previewDocInputRef.current?.click();
              }
            }}
            className={`flex min-h-[112px] cursor-pointer items-center justify-between gap-4 rounded-lg border border-dashed px-5 py-4 transition-colors ${
              errors.previewDokumen
                ? "border-destructive bg-destructive/5"
                : isDraggingPreviewDoc
                  ? "border-primary bg-muted/60"
                  : "border-border bg-muted/30 hover:border-foreground/40 hover:bg-muted/50"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                <Upload className="size-4" aria-hidden="true" />
              </div>
              <div className="space-y-0.5 text-left">
                <p className="text-sm font-medium text-foreground">
                  {uploadingPreviewDoc
                    ? "Mengunggah dokumen preview ke Supabase Storage..."
                    : "Pilih atau seret dokumen preview ke sini"}
                </p>
                <p className="text-xs font-normal text-muted-foreground">
                  Khusus format PDF — maksimum 25 MB
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground shadow-xs">
              Pilih File
            </span>
            <input
              ref={previewDocInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => {
                void handleUploadPreviewDocument(e.target.files);
                e.target.value = "";
              }}
              className="hidden"
            />
          </div>
        )}

        {errors.previewDokumen && !previewDokumen && (
          <p className="text-xs font-medium text-destructive">
            Dokumen preview (PDF) wajib diunggah.
          </p>
        )}
      </SectionCard>

      <Dialog open={isPreviewModalOpen} onOpenChange={setIsPreviewModalOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              <span>{previewDokumen?.nama}</span>
              <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                Dokumen Preview
              </span>
            </DialogTitle>
            <DialogDescription className="flex items-center justify-between gap-2 text-xs">
              <span>
                {previewDokumen?.tipe} · {previewDokumen?.ukuran}
              </span>
              {previewDokumen?.url && (
                <a
                  href={previewDokumen.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
                >
                  Buka di tab baru <ExternalLink className="size-3" />
                </a>
              )}
            </DialogDescription>
          </DialogHeader>

          {previewDokumen?.url && (
            <div className="overflow-hidden rounded-lg border border-border bg-muted/40">
              {["JPG", "JPEG", "PNG", "WEBP"].includes(previewDokumen.tipe.toUpperCase()) ? (
                <div className="flex max-h-[70vh] items-center justify-center p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewDokumen.url}
                    alt={previewDokumen.nama}
                    className="max-h-[65vh] w-auto rounded object-contain"
                  />
                </div>
              ) : (
                <iframe
                  src={previewDokumen.url}
                  title={`Preview ${previewDokumen.nama}`}
                  className="h-[70vh] w-full bg-background"
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Footer Action Bar */}
      <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-xs">
        <span className="text-xs font-normal text-muted-foreground">
          {footerNote ?? "Pastikan seluruh data bertanda bintang (*) sudah terisi dengan benar."}
        </span>
        <Button type="submit" disabled={saving}>
          {saving ? "Menyimpan..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
