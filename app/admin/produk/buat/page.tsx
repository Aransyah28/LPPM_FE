"use client";

import { useAdminStore, addBook } from "@/stores/admin-store";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Image as ImageIcon,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PublishSubmission } from "@/lib/types";

function BuatProdukInner({
  prefillSubmission,
  submissionId,
}: {
  prefillSubmission?: PublishSubmission;
  submissionId: string | null;
}) {
  const router = useRouter();
  const categories = useAdminStore((state) => state.categories);

  // Form states
  const [saving, setSaving] = useState(false);
  const [judul, setJudul] = useState(() => prefillSubmission?.judulKarya || "");
  const [kategori, setKategori] = useState(() => prefillSubmission?.kategori || "");
  const [deskripsi, setDeskripsi] = useState(() => prefillSubmission?.deskripsi || "");
  const [isbn, setIsbn] = useState(() => prefillSubmission?.isbn || "");
  const [tahunTerbit, setTahunTerbit] = useState(() => prefillSubmission?.tahunTerbit || "");
  const [harga, setHarga] = useState(() =>
    prefillSubmission?.harga ? String(prefillSubmission.harga) : ""
  );
  const [berat, setBerat] = useState("");
  const [panjang, setPanjang] = useState("");
  const [lebar, setLebar] = useState("");
  const [tinggi, setTinggi] = useState("");
  const [inputKataKunci, setInputKataKunci] = useState("");
  const [kataKunciList, setKataKunciList] = useState<string[]>(() =>
    prefillSubmission?.kataKunci && prefillSubmission.kataKunci.length > 0
      ? prefillSubmission.kataKunci
      : []
  );
  const [penulisList, setPenulisList] = useState<string[]>(() => {
    if (prefillSubmission?.daftarPenulis && prefillSubmission.daftarPenulis.length > 0) {
      return prefillSubmission.daftarPenulis;
    }
    if (prefillSubmission?.penulis) {
      return [prefillSubmission.penulis];
    }
    return [""];
  });
  const [gambarList, setGambarList] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (prefillSubmission) {
      toast.info(`Form telah terisi otomatis dari pengajuan ${prefillSubmission.id}`);
    }
  }, [prefillSubmission]);

  // Keyword handlers
  const handleAddKataKunci = () => {
    const trimmed = inputKataKunci.trim();
    if (!trimmed) return;
    if (kataKunciList.includes(trimmed)) {
      toast.warning("Kata kunci sudah ada di daftar.");
      return;
    }
    setKataKunciList([...kataKunciList, trimmed]);
    setInputKataKunci("");
  };

  const handleRemoveKataKunci = (tag: string) => {
    setKataKunciList(kataKunciList.filter((k) => k !== tag));
  };

  // Author handlers
  const handleAuthorChange = (index: number, val: string) => {
    const updated = [...penulisList];
    updated[index] = val;
    setPenulisList(updated);
  };

  const handleAddAuthor = () => {
    setPenulisList([...penulisList, ""]);
  };

  const handleRemoveAuthor = (index: number) => {
    if (penulisList.length <= 1) {
      setPenulisList([""]);
      return;
    }
    setPenulisList(penulisList.filter((_, i) => i !== index));
  };

  const handleMoveAuthor = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === penulisList.length - 1) return;
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    const updated = [...penulisList];
    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    setPenulisList(updated);
  };

  // Image mockup picker
  const handleSimulateUpload = () => {
    const sampleImages = [
      "/books/book-1.webp",
      "/books/book-2.webp",
      "/books/book-3.webp",
    ];
    const nextImg = sampleImages[gambarList.length % sampleImages.length];
    setGambarList([...gambarList, nextImg]);
    toast.success("Gambar berhasil ditambahkan ke daftar pratinjau.");
  };

  // Submit form -> Save as draft
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, boolean> = {};

    if (!judul.trim()) newErrors.judul = true;
    if (!kategori) newErrors.kategori = true;
    if (!deskripsi.trim()) newErrors.deskripsi = true;
    if (!isbn.trim()) newErrors.isbn = true;
    if (!tahunTerbit.trim()) newErrors.tahunTerbit = true;
    if (!harga.trim()) newErrors.harga = true;
    if (!berat.trim()) newErrors.berat = true;
    if (!panjang.trim()) newErrors.panjang = true;
    if (!lebar.trim()) newErrors.lebar = true;
    if (!tinggi.trim()) newErrors.tinggi = true;

    const filteredAuthors = penulisList.map((p) => p.trim()).filter(Boolean);
    if (filteredAuthors.length === 0) newErrors.penulis = true;

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error("Semua formulir wajib diisi sebelum menyimpan produk.");
      return;
    }

    setErrors({});

    const hargaNum = parseInt(harga.replace(/\D/g, ""), 10) || 0;
    const beratNum = parseFloat(berat) || 0;
    const panjangNum = parseFloat(panjang) || 0;
    const lebarNum = parseFloat(lebar) || 0;
    const tinggiNum = parseFloat(tinggi) || 0;

    const primaryAuthor = filteredAuthors[0] || "Admin LPPM";

    const newProduct = {
      judul: judul.trim(),
      penulis: primaryAuthor,
      harga: hargaNum,
      stok: 10,
      coverUrl: gambarList[0] || "/books/book-1.webp",
      kategori: kategori || "Umum",
      status: "draft" as const,
      deskripsi: deskripsi.trim(),
      isbn: isbn.trim(),
      tahunTerbit: tahunTerbit.trim(),
      berat: beratNum,
      panjang: panjangNum,
      lebar: lebarNum,
      tinggi: tinggiNum,
      kataKunci: kataKunciList,
      daftarPenulis: filteredAuthors,
      gambarProduk: gambarList,
      terakhirDiubah: new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date()),
    };

    if (saving) return;
    setSaving(true);
    const result = await addBook({ ...newProduct, submissionId: submissionId ?? undefined });
    if (!result.ok) { setSaving(false); toast.error(result.message); return; }
    toast.success("Produk berhasil disimpan dalam status Draft!");
    router.push("/admin/produk/draft");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      {/* Header and Back Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Buat Produk
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Lengkapi informasi dan aset untuk membuat produk baru.
          </p>
        </div>

        <Link
          href="/admin/produk"
          className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50 transition-colors self-start sm:self-auto"
        >
          Kembali
        </Link>
      </div>

      {/* Section 1: Informasi Produk Card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] sm:p-6 space-y-6">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Informasi Produk</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Isi setiap kelompok informasi secara berurutan agar produk siap dipublikasikan.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-8">
          {/* Sub 1: Informasi Dasar */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h3 className="text-xs font-semibold text-slate-800">Informasi Dasar</h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                Identitas utama yang membantu pembeli mengenali produk.
              </p>
            </div>
            <div className="lg:col-span-8 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Judul Produk <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: Transformasi Digital dalam Pengelolaan Perguruan Tinggi"
                  value={judul}
                  onChange={(e) => {
                    setJudul(e.target.value);
                    if (errors.judul) setErrors({ ...errors, judul: false });
                  }}
                  className={`h-9 rounded-md bg-white text-xs placeholder:text-slate-400 focus-visible:ring-blue-500 ${
                    errors.judul ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200"
                  }`}
                />
                {errors.judul && (
                  <p className="text-[11px] text-rose-500">Judul produk wajib diisi.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Kategori <span className="text-rose-500">*</span>
                </label>
                <Select
                  value={kategori}
                  onValueChange={(val) => {
                    setKategori(val ?? "");
                    if (errors.kategori) setErrors({ ...errors, kategori: false });
                  }}
                >
                  <SelectTrigger
                    className={`h-9 w-full rounded-md bg-white text-xs ${
                      errors.kategori ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200"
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
                  <p className="text-[11px] text-rose-500">Kategori produk wajib dipilih.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Deskripsi Produk <span className="text-rose-500">*</span>
                </label>
                <Textarea
                  placeholder="Tuliskan deskripsi lengkap mengenai buku, bab materi, atau keunggulan produk..."
                  rows={4}
                  value={deskripsi}
                  onChange={(e) => {
                    setDeskripsi(e.target.value);
                    if (errors.deskripsi) setErrors({ ...errors, deskripsi: false });
                  }}
                  className={`rounded-md bg-white text-xs placeholder:text-slate-400 focus-visible:ring-blue-500 ${
                    errors.deskripsi ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200"
                  }`}
                />
                {errors.deskripsi && (
                  <p className="text-[11px] text-rose-500">Deskripsi produk wajib diisi.</p>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Sub 2: Detail Penerbitan */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h3 className="text-xs font-semibold text-slate-800">Detail Penerbitan</h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                Data bibliografi produk yang diterbitkan.
              </p>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  ISBN <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: 978-623-93350-1-6"
                  value={isbn}
                  onChange={(e) => {
                    setIsbn(e.target.value);
                    if (errors.isbn) setErrors({ ...errors, isbn: false });
                  }}
                  className={`h-9 rounded-md bg-white text-xs placeholder:text-slate-400 focus-visible:ring-blue-500 ${
                    errors.isbn ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200"
                  }`}
                />
                {errors.isbn && (
                  <p className="text-[11px] text-rose-500">ISBN wajib diisi.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Tahun Terbit <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: 2025"
                  value={tahunTerbit}
                  onChange={(e) => {
                    setTahunTerbit(e.target.value);
                    if (errors.tahunTerbit) setErrors({ ...errors, tahunTerbit: false });
                  }}
                  className={`h-9 rounded-md bg-white text-xs placeholder:text-slate-400 focus-visible:ring-blue-500 ${
                    errors.tahunTerbit ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200"
                  }`}
                />
                {errors.tahunTerbit && (
                  <p className="text-[11px] text-rose-500">Tahun terbit wajib diisi.</p>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Sub 3: Harga dan Penjualan */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h3 className="text-xs font-semibold text-slate-800">Harga dan Penjualan</h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                Tentukan harga jual produk pada katalog.
              </p>
            </div>
            <div className="lg:col-span-8">
              <div className="space-y-1.5 max-w-xs">
                <label className="text-xs font-medium text-slate-700">
                  Harga <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                    Rp
                  </span>
                  <Input
                    type="number"
                    placeholder="0"
                    value={harga}
                    onChange={(e) => {
                      setHarga(e.target.value);
                      if (errors.harga) setErrors({ ...errors, harga: false });
                    }}
                    className={`h-9 rounded-md bg-white pl-9 text-xs placeholder:text-slate-400 focus-visible:ring-blue-500 ${
                      errors.harga ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200"
                    }`}
                  />
                </div>
                {errors.harga && (
                  <p className="text-[11px] text-rose-500">Harga produk wajib diisi.</p>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Sub 4: Dimensi dan Pengiriman */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h3 className="text-xs font-semibold text-slate-800">Dimensi dan Pengiriman</h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                Masukkan berat dan ukuran fisik produk untuk kebutuhan pengiriman.
              </p>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Berat (kg) <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.0"
                  value={berat}
                  onChange={(e) => {
                    setBerat(e.target.value);
                    if (errors.berat) setErrors({ ...errors, berat: false });
                  }}
                  className={`h-9 rounded-md bg-white text-xs placeholder:text-slate-400 focus-visible:ring-blue-500 ${
                    errors.berat ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200"
                  }`}
                />
                {errors.berat && (
                  <p className="text-[11px] text-rose-500">Berat wajib diisi.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Panjang (cm) <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="number"
                  placeholder="0"
                  value={panjang}
                  onChange={(e) => {
                    setPanjang(e.target.value);
                    if (errors.panjang) setErrors({ ...errors, panjang: false });
                  }}
                  className={`h-9 rounded-md bg-white text-xs placeholder:text-slate-400 focus-visible:ring-blue-500 ${
                    errors.panjang ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200"
                  }`}
                />
                {errors.panjang && (
                  <p className="text-[11px] text-rose-500">Panjang wajib diisi.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Lebar (cm) <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="number"
                  placeholder="0"
                  value={lebar}
                  onChange={(e) => {
                    setLebar(e.target.value);
                    if (errors.lebar) setErrors({ ...errors, lebar: false });
                  }}
                  className={`h-9 rounded-md bg-white text-xs placeholder:text-slate-400 focus-visible:ring-blue-500 ${
                    errors.lebar ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200"
                  }`}
                />
                {errors.lebar && (
                  <p className="text-[11px] text-rose-500">Lebar wajib diisi.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Tinggi (cm) <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="number"
                  placeholder="0"
                  value={tinggi}
                  onChange={(e) => {
                    setTinggi(e.target.value);
                    if (errors.tinggi) setErrors({ ...errors, tinggi: false });
                  }}
                  className={`h-9 rounded-md bg-white text-xs placeholder:text-slate-400 focus-visible:ring-blue-500 ${
                    errors.tinggi ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200"
                  }`}
                />
                {errors.tinggi && (
                  <p className="text-[11px] text-rose-500">Tinggi wajib diisi.</p>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Sub 5: Metadata Produk */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h3 className="text-xs font-semibold text-slate-800">Metadata Produk</h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                Tambahkan kata kunci dan penulis untuk mempermudah pencarian serta atribusi.
              </p>
            </div>
            <div className="lg:col-span-8 space-y-6">
              {/* Kata Kunci */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-700">Kata Kunci</label>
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
                    className="h-9 rounded-md border-slate-200 bg-white text-xs placeholder:text-slate-400 focus-visible:ring-blue-500"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddKataKunci}
                    className="h-9 rounded-md border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Tambah
                  </Button>
                </div>

                {kataKunciList.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {kataKunciList.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveKataKunci(tag)}
                          className="text-slate-400 hover:text-red-500"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Daftar Penulis */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-700">
                  Daftar Penulis <span className="text-rose-500">*</span>
                </label>
                <div className="space-y-2">
                  {penulisList.map((penulis, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[11px] font-semibold text-blue-600">
                        {idx + 1}
                      </span>
                      <Input
                        type="text"
                        placeholder="Nama penulis"
                        value={penulis}
                        onChange={(e) => {
                          handleAuthorChange(idx, e.target.value);
                          if (errors.penulis) setErrors({ ...errors, penulis: false });
                        }}
                        className={`h-9 flex-1 rounded-md bg-white text-xs placeholder:text-slate-400 focus-visible:ring-blue-500 ${
                          errors.penulis && !penulis.trim()
                            ? "border-rose-500 ring-1 ring-rose-500"
                            : "border-slate-200"
                        }`}
                      />
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleMoveAuthor(idx, "up")}
                          disabled={idx === 0}
                          className="size-8 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleMoveAuthor(idx, "down")}
                          disabled={idx === penulisList.length - 1}
                          className="size-8 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveAuthor(idx)}
                          className="h-8 rounded-md border-rose-200 px-2.5 text-xs text-rose-600 hover:bg-rose-50"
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
                    onClick={handleAddAuthor}
                    className="h-9 w-full rounded-md border-dashed border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <Plus className="mr-1.5 size-3.5" />
                    Tambah Penulis
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Gambar Produk Card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Gambar Produk</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Unggah beberapa gambar. Setiap gambar memiliki konfigurasi crop tersendiri.
            </p>
          </div>
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600">
            {gambarList.length} gambar
          </span>
        </div>

        {/* Dropzone Box */}
        <div
          onClick={handleSimulateUpload}
          className="flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/30"
        >
          <Button
            type="button"
            variant="ghost"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:bg-transparent"
          >
            Pilih Beberapa Gambar
          </Button>
          <p className="text-[11px] text-slate-400 mt-1">
            JPG, PNG, atau WEBP - maksimum 5 MB per gambar
          </p>
        </div>

        {/* Preview Grid if images exist */}
        {gambarList.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-2">
            {gambarList.map((src, i) => (
              <div
                key={i}
                className="group relative aspect-[3/4] overflow-hidden rounded-md border border-slate-200 bg-slate-100"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="Preview" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setGambarList(gambarList.filter((_, idx) => idx !== i));
                  }}
                  className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-md bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-rose-600"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Action Bar */}
      <div className="flex items-center justify-end rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <Button
          type="submit" disabled={saving}
          className="h-10 rounded-md bg-[#2563eb] px-6 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
        >
          Simpan Produk
        </Button>
      </div>
    </form>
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
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          Memuat formulir produk...
        </div>
      }
    >
      <BuatProdukForm />
    </Suspense>
  );
}

