"use client";

import { create } from "zustand";
import { apiRequest } from "@/lib/api";
import {
  inferUploadMimeType,
  uploadFileToSignedUrl,
  type SignedUploadEntry,
} from "@/lib/file";
import type { Book, Category, Order, PublishSubmission, PublishSubmissionStatus } from "@/lib/types";

type Profile = { id: string; nama: string; email: string; role: "admin" | "user" };
type ResourceKey = "books" | "categories" | "orders" | "submissions";

const CACHE_TTL_MS = 30_000;
const sessionKey = "lppm-admin-session";
const empty = {
  user: null as Profile | null,
  books: [] as Book[],
  categories: [] as Category[],
  orders: [] as Order[],
  submissions: [] as PublishSubmission[],
  fetchedAt: {} as Partial<Record<ResourceKey, number>>,
};
export const useAdminStore = create(() => ({ ...empty }));

export function adminToken() {
  return sessionStorage.getItem(sessionKey);
}

export function logoutAdmin() {
  sessionStorage.removeItem(sessionKey);
  useAdminStore.setState({ ...empty, fetchedAt: {} });
}

async function adminRequest<T>(path: string, method = "GET", body?: unknown, signal?: AbortSignal) {
  const token = adminToken();
  const response = await apiRequest<T>(path, {
    signal, method, body: body === undefined ? undefined : JSON.stringify(body),
  }, token);
  // Discard replies from a session that closed while this request was running.
  if (adminToken() !== token) return {ok:false, message:"Sesi admin telah berubah."};
  if (response.status === 401 || response.status === 403) logoutAdmin();
  return { ...response, message: response.message || (response.ok ? "Perubahan tersimpan." : "Permintaan gagal.") };
}

export async function loginAdmin(email: string, password: string) {
  const res = await apiRequest<{ token: string; user: Profile }>("/auth/admin/login", {
    method: "POST", body: JSON.stringify({ email, password }),
  }, null);
  if (!res.ok || res.data?.user.role !== "admin" || !res.data.token) {
    return {ok:false, message:res.message || "Login admin gagal."};
  }
  sessionStorage.setItem(sessionKey, res.data.token);
  useAdminStore.setState({ ...empty, fetchedAt: {}, user: res.data.user });
  return {ok:true, message:"Login berhasil."};
}

async function loadList<T>(path: string, paged: boolean, signal: AbortSignal) {
  const items: T[] = [];
  let page = 1;
  while (true) {
    const res = await adminRequest<T[]>(paged ? path + "?limit=100&page=" + page : path, "GET", undefined, signal);
    if (!res.ok || !("data" in res) || !Array.isArray(res.data)) throw new Error(res.message);
    items.push(...res.data);
    if (!paged || page >= (res.meta?.totalPages ?? 1)) return items;
    page++;
  }
}

function getPageRequirements(path: string): Record<ResourceKey, boolean> {
  const overview = path === "/admin" || path === "/admin/reports";
  const products = path.startsWith("/admin/products");
  const productEdit = /^\/admin\/products\/[^/]+\/edit/.test(path);
  return {
    books: overview || (products && path !== "/admin/products/new"),
    categories: overview || products || path === "/admin/categories",
    orders: overview || path.startsWith("/admin/orders"),
    submissions:
      path.startsWith("/admin/submissions") ||
      path === "/admin/products/new" ||
      productEdit,
  };
}

export function hasCachedAdminData(
  path: string,
  state: ReturnType<typeof useAdminStore.getState>,
): boolean {
  if (state.user?.role !== "admin") return false;
  const reqs = getPageRequirements(path);
  return (Object.keys(reqs) as ResourceKey[]).every(
    (key) => !reqs[key] || Boolean(state.fetchedAt[key]),
  );
}

export async function loadAdminPage(path: string, signal: AbortSignal, force = false) {
  const token = adminToken();
  const state = useAdminStore.getState();
  const reqs = getPageRequirements(path);
  const now = Date.now();
  const shouldFetch = (key: ResourceKey) =>
    reqs[key] && (force || !state.fetchedAt[key] || now - (state.fetchedAt[key] ?? 0) > CACHE_TTL_MS);

  const needsProfile = state.user?.role !== "admin";
  const fetchBooks = shouldFetch("books");
  const fetchCategories = shouldFetch("categories");
  const fetchOrders = shouldFetch("orders");
  const fetchSubmissions = shouldFetch("submissions");

  if (!needsProfile && !fetchBooks && !fetchCategories && !fetchOrders && !fetchSubmissions) {
    return;
  }

  const [profileRes, books, categories, orders, submissions] = await Promise.all([
    needsProfile ? adminRequest<Profile>("/auth/me", "GET", undefined, signal) : Promise.resolve(null),
    fetchBooks ? loadList<Book>("/admin/books", true, signal) : Promise.resolve(null),
    fetchCategories ? loadList<Category>("/admin/categories", false, signal) : Promise.resolve(null),
    fetchOrders ? loadList<Order>("/admin/orders", true, signal) : Promise.resolve(null),
    fetchSubmissions ? loadList<PublishSubmission>("/admin/submissions", true, signal) : Promise.resolve(null),
  ]);

  if (profileRes) {
    if (!profileRes.ok || !("data" in profileRes) || profileRes.data?.role !== "admin") {
      if (profileRes.ok) logoutAdmin();
      throw new Error(profileRes.message);
    }
  }

  if (signal.aborted || token !== adminToken()) return;

  const syncedAt = Date.now();
  useAdminStore.setState((prev) => ({
    ...(profileRes && "data" in profileRes && profileRes.data ? { user: profileRes.data } : {}),
    ...(books ? { books } : {}),
    ...(categories ? { categories } : {}),
    ...(orders ? { orders } : {}),
    ...(submissions ? { submissions } : {}),
    fetchedAt: {
      ...prev.fetchedAt,
      ...(books ? { books: syncedAt } : {}),
      ...(categories ? { categories: syncedAt } : {}),
      ...(orders ? { orders: syncedAt } : {}),
      ...(submissions ? { submissions: syncedAt } : {}),
    },
  }));
}

export async function updateSubmissionStatus(id: string, status: PublishSubmissionStatus) {
  const res = await adminRequest<PublishSubmission>(
    `/admin/submissions/${id}/status`,
    "PATCH",
    { status },
  );
  if (res.ok && "data" in res && res.data) {
    const saved = res.data;
    useAdminStore.setState((prev) => ({
      submissions: prev.submissions.map((item) => (item.id === saved.id ? saved : item)),
      fetchedAt: { ...prev.fetchedAt, submissions: Date.now() },
    }));
  }
  return res;
}

export const changeAdminPassword = (currentPassword: string, newPassword: string) =>
  adminRequest("/profile/password", "PATCH", { currentPassword, newPassword });

export async function changeAdminEmail(currentPassword: string, newEmail: string) {
  const res = await adminRequest<Profile>("/profile/email", "PATCH", {
    currentPassword,
    newEmail,
  });
  if (res.ok && "data" in res && res.data) {
    useAdminStore.setState({ user: res.data });
  }
  return res;
}

type BookMutationPayload = Partial<Book> & {
  originalPrice?: number | null;
  discountLabel?: string | null;
};

async function saveBook(path: string, method: string, body: BookMutationPayload) {
  const res = await adminRequest<Book>(path, method, body);
  if (res.ok && "data" in res && res.data) {
    const saved = res.data;
    useAdminStore.setState((prev) => ({
      books: [saved, ...prev.books.filter(book => book.id !== saved.id)],
      fetchedAt: { ...prev.fetchedAt, books: Date.now() },
    }));
  }
  return res;
}
export const addBook = (
  book: Omit<Book, "id"> & { originalPrice?: number; discountLabel?: string },
) => saveBook("/admin/books", "POST", book);
export const updateBook = (id: string, updates: BookMutationPayload) =>
  saveBook("/admin/books/" + id, "PATCH", updates);
export const setProductStatus = (id: string, status: Book["status"]) => saveBook("/admin/books/" + id + "/status", "PATCH", {status});

export async function bulkDiscountBooks(payload: {
  bookIds: string[];
  action: "apply" | "remove";
  discountPercent?: number;
}) {
  const res = await adminRequest<Book[]>("/admin/books/bulk-discount", "PATCH", payload);
  if (res.ok && "data" in res && Array.isArray(res.data)) {
    const updatedMap = new Map(res.data.map((item) => [item.id, item]));
    useAdminStore.setState((prev) => ({
      books: prev.books.map((book) => updatedMap.get(book.id) ?? book),
      fetchedAt: { ...prev.fetchedAt, books: Date.now() },
    }));
  }
  return res;
}

export async function uploadAdminProductImages(files: File[]) {
  if (files.length === 0) {
    return { ok: false, urls: [] as string[], message: "Tidak ada gambar yang dipilih." };
  }

  try {
    const signRes = await adminRequest<{ uploads: SignedUploadEntry[] }>(
      "/admin/uploads/product-images/sign",
      "POST",
      {
        files: files.map((file) => ({
          filename: file.name,
          mimeType: inferUploadMimeType(file),
          sizeBytes: file.size,
        })),
      },
    );

    if (!signRes.ok || !("data" in signRes) || !signRes.data?.uploads || signRes.data.uploads.length !== files.length) {
      return {
        ok: false,
        urls: [] as string[],
        message: signRes.message || "Gagal membuat signed upload URL gambar produk.",
      };
    }

    const uploads = signRes.data.uploads;
    await Promise.all(
      uploads.map((entry, index) =>
        uploadFileToSignedUrl(files[index], entry.signedUrl, entry.mimeType),
      ),
    );

    return {
      ok: true,
      urls: uploads.map((entry) => entry.publicUrl),
      message: signRes.message,
    };
  } catch (error) {
    return {
      ok: false,
      urls: [] as string[],
      message: error instanceof Error ? error.message : "Gagal mengunggah file gambar.",
    };
  }
}

export async function uploadAdminProductPreview(file: File) {
  try {
    const signRes = await adminRequest<SignedUploadEntry>(
      "/admin/uploads/product-preview/sign",
      "POST",
      {
        file: {
          filename: file.name,
          mimeType: inferUploadMimeType(file),
          sizeBytes: file.size,
        },
      },
    );

    if (!signRes.ok || !("data" in signRes) || !signRes.data) {
      return {
        ok: false,
        document: null,
        message: signRes.message || "Gagal membuat signed upload URL preview dokumen.",
      };
    }

    const signed = signRes.data;
    await uploadFileToSignedUrl(file, signed.signedUrl, signed.mimeType);

    return {
      ok: true,
      document: {
        nama: signed.nama,
        tipe: signed.tipe,
        ukuran: signed.ukuran,
        url: signed.publicUrl,
      },
      message: signRes.message,
    };
  } catch (error) {
    return {
      ok: false,
      document: null,
      message: error instanceof Error ? error.message : "Gagal mengunggah file preview dokumen.",
    };
  }
}

async function saveCategory(id: string | null, method: string, body?: Omit<Category,"id">) {
  const res = await adminRequest<Category>("/admin/categories" + (id ? "/" + id : ""), method, body);
  if (res.ok) {
    const saved = "data" in res && res.data;
    useAdminStore.setState((prev) => ({
      categories: [
        ...prev.categories.filter(category => category.id !== id), ...(saved ? [saved] : []),
      ],
      fetchedAt: { ...prev.fetchedAt, categories: Date.now() },
    }));
  }
  return res;
}
export const addCategory = (data: Omit<Category,"id">) => saveCategory(null, "POST", data);
export const updateCategory = (id: string, data: Omit<Category,"id">) => saveCategory(id, "PATCH", data);
export const deleteCategory = (id: string) => saveCategory(id, "DELETE");

export async function bulkDeleteCategories(ids: string[]) {
  const res = await adminRequest<{ deletedIds: string[] }>(
    "/admin/categories/bulk-delete",
    "POST",
    { ids },
  );
  if (res.ok && "data" in res && Array.isArray(res.data?.deletedIds)) {
    const deletedSet = new Set(res.data.deletedIds);
    useAdminStore.setState((prev) => ({
      categories: prev.categories.filter((category) => !deletedSet.has(category.id)),
      fetchedAt: { ...prev.fetchedAt, categories: Date.now() },
    }));
  }
  return res;
}

export interface AdminSubmissionStreamEvent {
  id: string;
  kode: string;
  judulKarya: string;
  createdAt: string;
}

export function subscribeAdminSubmissionStream(
  onCreated: (event: AdminSubmissionStreamEvent) => void,
): () => void {
  const apiBase =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000/api/v1";
  let closed = false;
  let controller: AbortController | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  const scheduleReconnect = () => {
    if (closed || retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      void connect();
    }, 4000);
  };

  const connect = async () => {
    if (closed) return;
    const token = adminToken();
    if (!token) return;

    controller = new AbortController();
    try {
      const response = await fetch(`${apiBase}/admin/submissions/stream`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "text/event-stream",
        },
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        if (response.status === 401 || response.status === 403) return;
        scheduleReconnect();
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (!closed) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";

        for (const block of blocks) {
          let eventName = "message";
          let dataLine = "";
          for (const line of block.split("\n")) {
            if (line.startsWith("event:")) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              dataLine = line.slice(5).trim();
            }
          }

          if (eventName === "submission-created" && dataLine) {
            try {
              onCreated(JSON.parse(dataLine) as AdminSubmissionStreamEvent);
            } catch {
              // ignore malformed SSE event payload
            }
          }
        }
      }
    } catch {
      // AbortError on unmount or transient network error
    }

    scheduleReconnect();
  };

  void connect();

  return () => {
    closed = true;
    if (retryTimer) clearTimeout(retryTimer);
    controller?.abort();
  };
}
