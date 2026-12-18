export const UI_IMAGE_ASSETS = {
  dashboard: {
    heroSlides: [
      {
        lead: "Wawasan riset",
        title: "kini lebih mudah dijelajahi dan dikoleksi.",
        description:
          "Jelajahi jurnal ilmiah, buku ajar dosen, dan laporan riset dari LPPM UPN Veteran Jakarta dalam satu etalase.",
        imageUrl: "/images/home/sorotan-1.webp",
      },
      {
        lead: "Publikasi kampus",
        title: "pilihan dengan alur jelajah yang lebih rapi dan modern.",
        description:
          "Temukan terbitan unggulan, karya dosen, dan referensi akademik lebih cepat lewat etalase yang fokus pada konten.",
        imageUrl: "/images/home/sorotan-2.webp",
      },
      {
        lead: "Jurnal, laporan, dan buku",
        title: "tersusun dalam satu pengalaman etalase.",
        description:
          "Telusuri publikasi terbaru, koleksi unggulan, dan penawaran terbatas tanpa berpindah antar tampilan katalog.",
        imageUrl: "/images/home/sorotan-3.webp",
      },
    ],
  },
} as const;

export const AUTH_BRANDING_ASSETS = {
  campusIconBasePaths: ["/icon_campus", "/images/icon_campus"],
  campusIconExtensions: ["png", "svg", "webp", "jpg", "jpeg", "ico"],
} as const;

export function getCampusIconSources(): string[] {
  return AUTH_BRANDING_ASSETS.campusIconBasePaths.flatMap((basePath) =>
    AUTH_BRANDING_ASSETS.campusIconExtensions.map((ext) => `${basePath}.${ext}`)
  );
}
