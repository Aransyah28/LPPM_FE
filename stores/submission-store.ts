"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { apiRequest } from "@/lib/api";
import type { PublishSubmission, PublishSubmissionStatus } from "@/lib/types";

const INITIAL_SUBMISSIONS: PublishSubmission[] = [
  {
    id: "PUB-2025-0084",
    judulKarya: "Transformasi Digital dalam Pengelolaan Perguruan Tinggi",
    kategori: "Teknologi & Pendidikan",
    tanggalPengajuan: "28 Mei 2025",
    penulis: "Dr. Andika Pratama, S.Kom., M.T.",
    status: "menunggu",
    isbn: "978-623-93350-1-6",
    tahunTerbit: "2025",
    harga: 148000,
    deskripsi:
      "Buku ini membahas transformasi digital dalam tata kelola perguruan tinggi, mulai dari perencanaan strategis, pengembangan layanan akademik, hingga pemanfaatan data untuk pengambilan keputusan. Pembahasan disertai studi kasus dan pendekatan praktis yang relevan dengan institusi pendidikan tinggi di Indonesia.",
    kataKunci: [
      "Transformasi digital",
      "Perguruan tinggi",
      "Tata kelola",
      "Teknologi pendidikan",
    ],
    daftarPenulis: [
      "Dr. Andika Pratama, S.Kom., M.T.",
      "Rina Kusumawati, S.E., M.M.",
      "Prof. Dr. Hendra Wijaya, M.Sc.",
    ],
    aset: [
      {
        nama: "Sampul_Depan.png",
        tipe: "PNG",
        ukuran: "1.1 MB",
      },
      {
        nama: "Gambar_Produk.png",
        tipe: "PNG",
        ukuran: "0.9 MB",
      },
      {
        nama: "Gambar_Produk2.png",
        tipe: "PNG",
        ukuran: "0.6 MB",
      },
    ],
  },
  {
    id: "PUB-2025-0081",
    judulKarya: "Kebijakan Publik: Teori, Analisis, dan Praktik",
    kategori: "Ilmu Sosial",
    tanggalPengajuan: "22 Mei 2025",
    penulis: "Prof. Dr. Hendra Wijaya, M.Sc.",
    status: "menunggu",
    isbn: "978-623-93350-8-7",
    tahunTerbit: "2025",
    harga: 125000,
    deskripsi:
      "Pendekatan terpadu formulasi, implementasi, dan evaluasi kebijakan publik di tingkat daerah dan nasional.",
    kataKunci: ["Kebijakan publik", "Tata pemerintahan", "Analisis sosial"],
    daftarPenulis: ["Prof. Dr. Hendra Wijaya, M.Sc."],
    aset: [{ nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "0.8 MB" }],
  },
  {
    id: "PUB-2025-0080",
    judulKarya: "Metodologi Penelitian Sosial Kontemporer",
    kategori: "Metodologi Penelitian",
    tanggalPengajuan: "20 Mei 2025",
    penulis: "Dr. Rina Kusumawati, S.E., M.M.",
    status: "menunggu",
    isbn: "978-623-93350-5-4",
    tahunTerbit: "2025",
    harga: 140000,
    deskripsi:
      "Panduan praktis dan teoritis metode riset kuantitatif dan kualitatif untuk civitas akademika perguruan tinggi.",
    kataKunci: ["Metodologi penelitian", "Riset sosial", "Kualitatif & Kuantitatif"],
    daftarPenulis: ["Dr. Rina Kusumawati, S.E., M.M."],
    aset: [{ nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "1.4 MB" }],
  },
  {
    id: "PUB-2025-0079",
    judulKarya: "Manajemen Risiko pada Organisasi Sektor Publik",
    kategori: "Ekonomi & Bisnis",
    tanggalPengajuan: "18 Mei 2025",
    penulis: "Drs. Budi Santoso, M.Si.",
    status: "menunggu",
    isbn: "978-623-93350-9-1",
    tahunTerbit: "2025",
    harga: 130000,
    deskripsi:
      "Kajian manajemen risiko komprehensif bagi instansi pemerintahan dan badan usaha milik negara dalam menjaga akuntabilitas.",
    kataKunci: ["Manajemen risiko", "Sektor publik", "Akuntabilitas"],
    daftarPenulis: ["Drs. Budi Santoso, M.Si."],
    aset: [{ nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "1.2 MB" }],
  },
  {
    id: "PUB-2025-0078",
    judulKarya: "Komunikasi Strategis di Era Media Digital",
    kategori: "Komunikasi",
    tanggalPengajuan: "15 Mei 2025",
    penulis: "Dr. Maya Indah, S.I.Kom., M.I.Kom.",
    status: "menunggu",
    isbn: "978-623-93350-6-1",
    tahunTerbit: "2025",
    harga: 118000,
    deskripsi:
      "Strategi komunikasi publik dan korporat menghadapi disrupsi media sosial dan keterbukaan informasi publik.",
    kataKunci: ["Komunikasi strategis", "Media digital", "Humas"],
    daftarPenulis: ["Dr. Maya Indah, S.I.Kom., M.I.Kom."],
    aset: [{ nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "1.1 MB" }],
  },
  {
    id: "PUB-2025-0077",
    judulKarya: "Pengantar Ekonomi Kreatif dan Kewirausahaan Berkelanjutan",
    kategori: "Ekonomi & Bisnis",
    tanggalPengajuan: "10 Mei 2025",
    penulis: "Prof. Dr. Ahmad Dahlan, S.E., M.B.A.",
    status: "menunggu",
    isbn: "978-623-93350-3-0",
    tahunTerbit: "2025",
    harga: 112000,
    deskripsi:
      "Prinsip-prinsip pengembangan kewirausahaan berbasis ekonomi kreatif dan keberlanjutan lingkungan bagi mahasiswa dan pelaku usaha.",
    kataKunci: ["Ekonomi kreatif", "Kewirausahaan", "Bisnis berkelanjutan"],
    daftarPenulis: ["Prof. Dr. Ahmad Dahlan, S.E., M.B.A."],
    aset: [{ nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "1.0 MB" }],
  },
  {
    id: "PUB-2025-0083",
    judulKarya: "Hukum Siber dan Perlindungan Data Pribadi di Indonesia",
    kategori: "Hukum",
    tanggalPengajuan: "27 Mei 2025",
    penulis: "Dr. Siti Rahmawati, S.H., M.H.",
    status: "diproses",
    isbn: "978-623-93350-2-2",
    tahunTerbit: "2025",
    harga: 148000,
    deskripsi:
      "Kajian komprehensif mengenai regulasi perlindungan data pribadi dan kejahatan siber di era transformasi digital Indonesia.",
    kataKunci: ["Hukum siber", "Data pribadi", "Regulasi digital"],
    daftarPenulis: ["Dr. Siti Rahmawati, S.H., M.H."],
    aset: [{ nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "1.2 MB" }],
  },
  {
    id: "PUB-2025-0082",
    judulKarya: "Dasar-Dasar Hukum Bisnis Internasional",
    kategori: "Hukum",
    tanggalPengajuan: "25 Mei 2025",
    penulis: "Farhan Hakim, S.H., LL.M.",
    status: "selesai",
    isbn: "978-623-93350-7-5",
    tahunTerbit: "2025",
    harga: 135000,
    deskripsi:
      "Pengantar hukum bisnis, perdagangan lintas batas, dan penyelesaian sengketa arbitrase komersial internasional.",
    kataKunci: ["Hukum bisnis", "Internasional", "Perdagangan"],
    daftarPenulis: ["Farhan Hakim, S.H., LL.M."],
    aset: [{ nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "0.9 MB" }],
  },
  {
    id: "PUB-2025-0033",
    judulKarya: "Hukum Siber dan Perlindungan Data Pribadi di Indonesia",
    kategori: "Hukum",
    tanggalPengajuan: "27 Mei 2025",
    penulis: "Dr. Siti Rahmawati, S.H., M.H.",
    status: "menunggu",
    isbn: "978-602-12345-8-9",
    tahunTerbit: "2025",
    harga: 135000,
    deskripsi:
      "Kajian komprehensif mengenai regulasi perlindungan data pribadi dan kejahatan siber di era transformasi digital Indonesia.",
    kataKunci: ["Hukum siber", "Data pribadi", "Regulasi digital"],
    daftarPenulis: [
      "Dr. Siti Rahmawati, S.H., M.H.",
      "Ahmad Fauzi, S.H., LL.M.",
    ],
    aset: [
      { nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "1.2 MB" },
      { nama: "Naskah_Final.pdf", tipe: "PDF", ukuran: "4.5 MB" },
    ],
  },
  {
    id: "PUB-2025-0032",
    judulKarya: "Pengantar Ekonomi Kreatif dan Kewirausahaan Berkelanjutan",
    kategori: "Ekonomi & Bisnis",
    tanggalPengajuan: "25 Mei 2025",
    penulis: "M. Faisal Akbar, S.E., M.M.",
    status: "menunggu",
    isbn: "978-602-98765-4-3",
    tahunTerbit: "2025",
    harga: 112000,
    deskripsi:
      "Prinsip-prinsip pengembangan kewirausahaan berbasis ekonomi kreatif dan keberlanjutan lingkungan bagi mahasiswa dan pelaku usaha.",
    kataKunci: ["Ekonomi kreatif", "Kewirausahaan", "Bisnis berkelanjutan"],
    daftarPenulis: ["M. Faisal Akbar, S.E., M.M."],
    aset: [{ nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "1.0 MB" }],
  },
  {
    id: "PUB-2025-0031",
    judulKarya: "Kebijakan Publik: Teori, Analisis, dan Praktik",
    kategori: "Ilmu Sosial",
    tanggalPengajuan: "22 Mei 2025",
    penulis: "Drs. Hendro Wibowo, M.Si.",
    status: "menunggu",
    isbn: "978-623-11223-3-4",
    tahunTerbit: "2025",
    harga: 125000,
    deskripsi:
      "Pendekatan terpadu formulasi, implementasi, dan evaluasi kebijakan publik di tingkat daerah dan nasional.",
    kataKunci: ["Kebijakan publik", "Tata pemerintahan", "Analisis sosial"],
    daftarPenulis: ["Drs. Hendro Wibowo, M.Si."],
    aset: [{ nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "0.8 MB" }],
  },
  {
    id: "PUB-2025-0030",
    judulKarya: "Metodologi Penelitian Sosial Kontemporer",
    kategori: "Metodologi Penelitian",
    tanggalPengajuan: "20 Mei 2025",
    penulis: "Dr. Anisa Lestari, M.A.",
    status: "menunggu",
    isbn: "978-623-44556-7-8",
    tahunTerbit: "2025",
    harga: 140000,
    deskripsi:
      "Panduan praktis dan teoritis metode riset kuantitatif dan kualitatif untuk civitas akademika perguruan tinggi.",
    kataKunci: ["Metodologi penelitian", "Riset sosial", "Kualitatif & Kuantitatif"],
    daftarPenulis: ["Dr. Anisa Lestari, M.A."],
    aset: [{ nama: "Sampul_Depan.png", tipe: "PNG", ukuran: "1.4 MB" }],
  },
];

type SubmissionState = {
  submissions: PublishSubmission[];
  isLoading: boolean;
  error: string | null;
  fetchAdminSubmissions: () => Promise<void>;
  fetchMySubmissions: () => Promise<void>;
  getSubmissionById: (id: string) => PublishSubmission | undefined;
  markAsProcessed: (id: string) => Promise<{ ok: boolean; message?: string }>;
  updateSubmissionStatus: (
    id: string,
    status: PublishSubmissionStatus
  ) => Promise<{ ok: boolean; message?: string }>;
};

export const useSubmissionStore = create<SubmissionState>()(
  persist(
    (set, get) => ({
      submissions: INITIAL_SUBMISSIONS,
      isLoading: false,
      error: null,

      fetchAdminSubmissions: async () => {
        set({ isLoading: true, error: null });
        const res = await apiRequest<{ items?: PublishSubmission[] } | PublishSubmission[]>(
          "/admin/submissions"
        );
        if (res.ok && res.data) {
          const items = Array.isArray(res.data) ? res.data : res.data.items ?? [];
          set({ submissions: items, isLoading: false, error: null });
        } else {
          set({ isLoading: false, error: res.message || "Gagal memuat data pengajuan." });
        }
      },

      fetchMySubmissions: async () => {
        set({ isLoading: true, error: null });
        const res = await apiRequest<{ items?: PublishSubmission[] } | PublishSubmission[]>(
          "/submissions"
        );
        if (res.ok && res.data) {
          const items = Array.isArray(res.data) ? res.data : res.data.items ?? [];
          set({ submissions: items, isLoading: false, error: null });
        } else {
          set({ isLoading: false, error: res.message || "Gagal memuat pengajuan saya." });
        }
      },

      getSubmissionById: (id) => get().submissions.find((s) => s.id === id),

      markAsProcessed: async (id) => {
        const res = await apiRequest<PublishSubmission>(`/admin/submissions/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: "diproses" }),
        });
        if (res.ok) {
          set((state) => ({
            submissions: state.submissions.map((s) =>
              s.id === id ? { ...s, status: "diproses" } : s
            ),
          }));
          return { ok: true };
        }
        return { ok: false, message: res.message || "Gagal memproses pengajuan." };
      },

      updateSubmissionStatus: async (id, status) => {
        const res = await apiRequest<PublishSubmission>(`/admin/submissions/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        });
        if (res.ok) {
          set((state) => ({
            submissions: state.submissions.map((s) =>
              s.id === id ? { ...s, status } : s
            ),
          }));
          return { ok: true };
        }
        return { ok: false, message: res.message || "Gagal memperbarui status pengajuan." };
      },
    }),
    {
      name: "lppm-admin-submissions-v2",
      storage: createJSONStorage(() => localStorage),
    }
  )
);

