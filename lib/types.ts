export type UserRole = "PENGGUNA" | "ADMIN";

export type PublishSubmissionStatus = "menunggu" | "diproses" | "selesai";

export interface SubmissionAsset {
  nama: string;
  tipe: string;
  ukuran: string;
  url?: string;
  isPreview?: boolean;
}

export interface PublishSubmission {
  id: string; // e.g. "PUB-2025-0034"
  createdAt?: string;
  kode?: string;
  judulKarya: string;
  kategori: string;
  tanggalPengajuan: string; // e.g. "28 Mei 2025"
  penulis?: string;
  status: PublishSubmissionStatus;
  isbn?: string;
  tahunTerbit?: string;
  harga?: number;
  deskripsi?: string;
  kataKunci?: string[];
  daftarPenulis?: string[];
  aset?: SubmissionAsset[];
}

export interface Address {
  id: string;
  namaPenerima: string;
  telepon: string;
  alamatLengkap: string;
  provinsi: string;
  kota: string;
  kodePos: string;
}

export interface User {
  id: string;
  nama: string;
  email: string;
  passwordHashMock: string;
  role: UserRole;
  alamatList: Address[];
  createdAt: string;
}

export type ProductStatus = "draft" | "published" | "archived";

export interface Category {
  id: string;
  nama: string;
  deskripsi: string;
}

export interface Book {
  id: string;
  slug?: string;
  judul: string;
  penulis: string;
  harga: number;
  coverUrl: string;
  kategori: string;
  status: ProductStatus;
  terakhirDiubah?: string;
  updatedAt?: string;
  submissionId?: string;
  deskripsi?: string;
  isbn?: string;
  tahunTerbit?: string;
  berat?: number;
  panjang?: number;
  lebar?: number;
  tinggi?: number;
  kataKunci?: string[];
  daftarPenulis?: string[];
  gambarProduk?: string[];
  previewDokumen?: {
    nama: string;
    tipe: string;
    ukuran: string;
    url: string;
  } | null;
  discount?: {
    originalPrice: number;
    discountLabel: string;
  } | null;
}

export interface BookSearchMatch {
  matchedIn: Array<"judul" | "deskripsi">;
  matchedTerms: string[];
  isSemanticOnly: boolean;
  relevancePercent: number;
}

export interface BookSearchResult extends Book {
  searchMatch: BookSearchMatch;
}

export interface BookSearchMeta {
  query: string;
  total: number;
  returned: number;
  queryTerms: string[];
  relatedTerms: string[];
}

export type RecommendationEventType = "search" | "view" | "cart" | "like" | "dislike";

export interface RecommendationMeta {
  score: number;
  reason: string;
}

export interface RecommendedBook extends Book {
  recommendation: RecommendationMeta;
}

export interface SessionEvent {
  id: string;
  type: RecommendationEventType;
  timestamp: number;
  bookId: string | null;
  query: string | null;
}

export interface RecommendationSession {
  sessionId: string;
  events: SessionEvent[];
}

export interface SessionRecommendationPayload {
  sessionId: string | null;
  events: number;
  results: RecommendedBook[];
}

export interface CartItem {
  bookId: string;
  qty: number;
  hargaSnapshot: number;
  judul?: string;
  penulis?: string;
  coverUrl?: string;
}

export type PaymentMethod = "BCA_VA" | "BNI_VA" | "BRI_VA";
export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "menunggu_pembayaran"
  | "menunggu_pengiriman"
  | "sedang_dikirim"
  | "selesai"
  | "gagal";

export interface OrderItemProduct {
  id: string;
  judul: string;
  penulis?: string;
  harga: number;
  coverUrl?: string;
}

export interface Order {
  id: string;
  orderNumber?: string;
  items: CartItem[];
  subtotal: number;
  shippingFee?: number;
  adminFee?: number;
  biayaLayanan: number;
  discountTotal?: number;
  shipping?: {status?: string; courier?: string; trackingNumber?: string; history: {time: string; label: string; location?: string}[]};
  payment?: { status: string; paidAt?: string };
  paidAt?: string;
  total: number;
  address: Address;
  paymentMethod: PaymentMethod;
  vaNumber?: string;
  status: OrderStatus;
  createdAt: string;
  // Metadata for admin monitoring and customer info
  customerName?: string;
  customerEmail?: string;
  firstProductTitle?: string;
  otherProductsCount?: number;
}
