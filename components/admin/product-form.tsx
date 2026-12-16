"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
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
import { inferUploadMimeType } from "@/lib/file";
import { formatRupiah } from "@/lib/format";
import type { Category, ProductStatus } from "@/lib/types";
import { uploadAdminProductImages } from "@/stores/admin-store";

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
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [isDraggingImages, setIsDraggingImages] = useState(false);
  const [judul, setJudul] = useState(initialValues.judul);
  const [kategori, setKategori] = useState(initialValues.kategori);
  const [deskripsi, setDeskripsi] = useState(initialValues.deskripsi);
  const [isbn, setIsbn] = useState(initialValues.isbn);
  const [tahunTerbit, setTahunTerbit] = useState(initialValues.tahunTerbit);
  const [harga, setHarga] = useState(initialValues.harga);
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
      toast.success(`${res.urls.length} gambar berhasil diunggah ke Supabase Storage.`);
    } finally {
      setUploadingImages(false);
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
    if (stok.trim() === "" || Number.isNaN(Number(stok)) || Number(stok) < 0) newErrors.stok = true;
    if (!berat.trim()) newErrors.berat = true;
    if (!panjang.trim()) newErrors.panjang = true;
    if (!lebar.trim()) newErrors.lebar = true;
    if (!tinggi.trim()) newErrors.tinggi = true;

    const filteredAuthors = penulisList.map((p) => p.trim()).filter(Boolean);
    if (filteredAuthors.length === 0) newErrors.penulis = true;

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
              <span className="block text-xs text-slate-600">Terakhir diubah</span>
              <span className="text-xs font-medium tabular-nums text-slate-900">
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
            <h3 className="text-xs font-medium text-slate-900">Informasi Dasar</h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Identitas utama yang tampil dan membantu pembeli mengenali produk.
            </p>
          </div>

          <div className="space-y-4 lg:col-span-8">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-800">
                Judul Produk <span className="text-rose-600">*</span>
              </label>
              <Input
                type="text"
                placeholder="Contoh: Transformasi Digital dalam Pengelolaan Perguruan Tinggi"
                value={judul}
                onChange={(e) => {
                  setJudul(e.target.value);
                  clearError("judul");
                }}
                className={`h-9 text-xs ${
                  errors.judul ? "border-rose-500 ring-1 ring-rose-500" : ""
                }`}
              />
              {errors.judul && (
                <p className="text-xs font-medium text-rose-600">Judul produk wajib diisi.</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-800">
                  Kategori <span className="text-rose-600">*</span>
                </label>
                <Select
                  value={kategori}
                  onValueChange={(val) => {
                    setKategori(val ?? "");
                    clearError("kategori");
                  }}
                >
                  <SelectTrigger
                    className={`h-9 w-full bg-white text-xs text-slate-900 ${
                      errors.kategori
                        ? "border-rose-500 ring-1 ring-rose-500"
                        : "border-slate-300"
                    }`}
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
                  <p className="text-xs font-medium text-rose-600">
                    Kategori produk wajib dipilih.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-800">
                  Harga <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-600">
                    Rp
                  </span>
                  <Input
                    type="number"
                    placeholder="0"
                    value={harga}
                    onChange={(e) => {
                      setHarga(e.target.value);
                      clearError("harga");
                    }}
                    className={`h-9 pl-9 text-xs tabular-nums ${
                      errors.harga ? "border-rose-500 ring-1 ring-rose-500" : ""
                    }`}
                  />
                </div>
                {errors.harga && (
                  <p className="text-xs font-medium text-rose-600">Harga produk wajib diisi.</p>
                )}
                {submissionPrice !== undefined && (
                  <p className="text-xs font-normal text-slate-600">
                    Usulan harga pengajuan{submissionCode ? ` (${submissionCode})` : ""}:{" "}
                    <span className="font-medium tabular-nums text-slate-800">
                      {formatRupiah(submissionPrice)}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-800">
                Deskripsi Produk <span className="text-rose-600">*</span>
              </label>
              <Textarea
                placeholder="Tuliskan deskripsi lengkap mengenai buku, bab materi, atau keunggulan produk..."
                rows={4}
                value={deskripsi}
                onChange={(e) => {
                  setDeskripsi(e.target.value);
                  clearError("deskripsi");
                }}
                className={`border-slate-300 bg-white text-xs leading-5 text-slate-900 placeholder:text-slate-500 focus-visible:ring-blue-500 ${
                  errors.deskripsi ? "border-rose-500 ring-1 ring-rose-500" : ""
                }`}
              />
              {errors.deskripsi && (
                <p className="text-xs font-medium text-rose-600">
                  Deskripsi produk wajib diisi.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200" />

        {/* Sub 2: Detail Penerbitan */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-xs font-medium text-slate-900">
              Detail Penerbitan{mode === "edit" ? " & Status" : ""}
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Data bibliografi{mode === "edit" ? " dan status publikasi" : ""} produk di katalog.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-8">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-800">
                ISBN <span className="text-rose-600">*</span>
              </label>
              <Input
                type="text"
                placeholder="Contoh: 978-623-93350-1-6"
                value={isbn}
                onChange={(e) => {
                  setIsbn(e.target.value);
                  clearError("isbn");
                }}
                className={`h-9 text-xs tabular-nums ${
                  errors.isbn ? "border-rose-500 ring-1 ring-rose-500" : ""
                }`}
              />
              {errors.isbn && (
                <p className="text-xs font-medium text-rose-600">ISBN wajib diisi.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-800">
                Tahun Terbit <span className="text-rose-600">*</span>
              </label>
              <Input
                type="text"
                placeholder="Contoh: 2025"
                value={tahunTerbit}
                onChange={(e) => {
                  setTahunTerbit(e.target.value);
                  clearError("tahunTerbit");
                }}
                className={`h-9 text-xs tabular-nums ${
                  errors.tahunTerbit ? "border-rose-500 ring-1 ring-rose-500" : ""
                }`}
              />
              {errors.tahunTerbit && (
                <p className="text-xs font-medium text-rose-600">Tahun terbit wajib diisi.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-800">
                Stok <span className="text-rose-600">*</span>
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
                className={`h-9 text-xs tabular-nums ${
                  errors.stok ? "border-rose-500 ring-1 ring-rose-500" : ""
                }`}
              />
              {errors.stok ? (
                <p className="text-xs font-medium text-rose-600">
                  Stok wajib diisi (minimal 0).
                </p>
              ) : mode === "create" ? (
                <p className="text-xs font-normal text-slate-600">
                  Nilai default saat membuat produk baru adalah 10 unit.
                </p>
              ) : null}
            </div>

            {mode === "edit" && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-800">Status Publikasi</label>
                <Select
                  value={status}
                  onValueChange={(val) => setStatus((val as ProductStatus) ?? "published")}
                >
                  <SelectTrigger className="h-9 w-full border-slate-300 bg-white text-xs capitalize text-slate-900">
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

        <div className="border-t border-slate-200" />

        {/* Sub 3: Dimensi dan Pengiriman */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-xs font-medium text-slate-900">Dimensi dan Pengiriman</h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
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
                <label className="text-xs font-medium text-slate-800">
                  {dim.label} <span className="text-rose-600">*</span>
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
                  className={`h-9 text-xs tabular-nums ${
                    errors[dim.key] ? "border-rose-500 ring-1 ring-rose-500" : ""
                  }`}
                />
                {errors[dim.key] && (
                  <p className="text-xs font-medium text-rose-600">{dim.errMsg}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-200" />

        {/* Sub 4: Metadata Produk */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="text-xs font-medium text-slate-900">Metadata Produk</h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Tambahkan kata kunci dan daftar penulis untuk mempermudah pencarian serta atribusi.
            </p>
          </div>

          <div className="space-y-6 lg:col-span-8">
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-800">Kata Kunci</label>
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
                  className="h-9 text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddKataKunci}
                  className="h-9 border-slate-300 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Tambah
                </Button>
              </div>

              {kataKunciList.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {kataKunciList.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() =>
                          setKataKunciList((prev) => prev.filter((k) => k !== tag))
                        }
                        className="text-slate-500 hover:text-rose-600"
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
              <label className="text-xs font-medium text-slate-800">
                Daftar Penulis <span className="text-rose-600">*</span>
              </label>
              <div className="space-y-2">
                {penulisList.map((penulis, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-medium tabular-nums text-blue-700">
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
                      className={`h-9 flex-1 text-xs ${
                        errors.penulis && !penulis.trim()
                          ? "border-rose-500 ring-1 ring-rose-500"
                          : ""
                      }`}
                    />
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleMoveAuthor(idx, "up")}
                        disabled={idx === 0}
                        className="size-8 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        aria-label="Naikkan urutan penulis"
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleMoveAuthor(idx, "down")}
                        disabled={idx === penulisList.length - 1}
                        className="size-8 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                        aria-label="Turunkan urutan penulis"
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveAuthor(idx)}
                        className="h-8 border-rose-200 px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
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
                  className="h-9 w-full border-dashed border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="mr-1.5 size-3.5" />
                  Tambah Penulis
                </Button>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Section 2: Gambar Produk */}
      <SectionCard
        title="Gambar Produk"
        description={
          mode === "create"
            ? "Unggah beberapa gambar untuk pratinjau produk di katalog."
            : "Kelola gambar dan pilih sampul utama produk."
        }
        headerAction={
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium tabular-nums text-blue-700">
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
            isDraggingImages
              ? "border-blue-500 bg-blue-50/70"
              : "border-slate-300 bg-slate-50 hover:border-blue-500 hover:bg-blue-50/40"
          }`}
        >
          <Upload className="mb-2 size-5 text-blue-700" aria-hidden="true" />
          <span className="text-xs font-medium text-blue-700">
            {uploadingImages
              ? "Mengunggah gambar ke Supabase Storage..."
              : mode === "create"
                ? "Pilih atau Seret Beberapa Gambar"
                : "Tambah atau Seret Beberapa Gambar"}
          </span>
          <p className="mt-1 text-xs text-slate-600">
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

        {gambarList.length > 0 && (
          <div className="grid grid-cols-2 gap-4 pt-2 lg:grid-cols-4">
            {gambarList.map((src, i) => (
              <div
                key={`${src}-${i}`}
                className="group relative flex flex-col space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded border border-slate-200 bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="Preview" className="h-full w-full object-cover" />
                  {primaryCoverIndex === i && (
                    <span className="absolute left-2 top-2 rounded bg-blue-600 px-2 py-0.5 text-[11px] font-medium text-white shadow-xs">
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
                    className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-md bg-black/65 text-white opacity-0 transition-opacity hover:bg-rose-600 group-hover:opacity-100"
                    aria-label="Hapus gambar"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <span className="truncate font-medium text-slate-700">
                    {i === 0 ? "Sampul utama.jpg" : `Pratinjau-${i + 1}.jpg`}
                  </span>
                  {primaryCoverIndex !== i && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => setPrimaryCoverIndex(i)}
                      className="h-6 border-slate-300 px-2 text-[11px] font-medium text-slate-700"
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

      {/* Footer Action Bar */}
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <span className="text-xs font-medium text-slate-600">
          {footerNote ?? "Pastikan seluruh data bertanda bintang (*) sudah terisi dengan benar."}
        </span>
        <Button
          type="submit"
          disabled={saving}
          className="h-10 rounded-md bg-blue-600 px-6 text-xs font-medium text-white shadow-xs hover:bg-blue-700"
        >
          {saving ? "Menyimpan..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
