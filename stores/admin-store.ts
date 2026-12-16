"use client";

import { create } from "zustand";
import { apiRequest } from "@/lib/api";
import type { Book, Category, Order, PublishSubmission } from "@/lib/types";

type Profile = { id: string; nama: string; email: string; role: "admin" | "user" };
const sessionKey = "lppm-admin-session";
const empty = { user: null as Profile | null, books: [] as Book[], categories: [] as Category[], orders: [] as Order[], submissions: [] as PublishSubmission[] };
export const useAdminStore = create(() => ({ ...empty }));

export function adminToken() {
  return sessionStorage.getItem(sessionKey);
}

export function logoutAdmin() {
  sessionStorage.removeItem(sessionKey);
  useAdminStore.setState(empty);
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
  useAdminStore.setState({ ...empty, user: res.data.user });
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

export async function loadAdminPage(path: string, signal: AbortSignal) {
  const token = adminToken();
  const profile = await adminRequest<Profile>("/auth/me","GET",undefined,signal);
  if (!profile.ok || !("data" in profile) || profile.data?.role !== "admin") {
    if (profile.ok) logoutAdmin();
    throw new Error(profile.message);
  }
  const overview = path === "/admin" || path === "/admin/laporan";
  const products = path.startsWith("/admin/produk");
  const needsBooks = overview || (products && path !== "/admin/produk/buat");
  const needsCategories = overview || products || path === "/admin/kategori";
  const [books, categories, orders, submissions] = await Promise.all([
    needsBooks && loadList<Book>("/admin/books", true, signal),
    needsCategories && loadList<Category>("/admin/categories", false, signal),
    (overview || path.startsWith("/admin/pesanan")) && loadList<Order>("/admin/orders", true, signal),
    (path === "/admin" || path.startsWith("/admin/pengajuan") || path === "/admin/produk/buat") && loadList<PublishSubmission>("/admin/submissions", true, signal),
  ]);
  if (signal.aborted || token !== adminToken()) return;
  useAdminStore.setState({user: profile.data, ...(books && {books}), ...(categories && {categories}),
    ...(orders && {orders}), ...(submissions && {submissions})});
}

export const changeAdminPassword = (currentPassword: string, newPassword: string) =>
  adminRequest("/admin/password", "PATCH", { currentPassword, newPassword });

async function saveBook(path: string, method: string, body: Partial<Book>) {
  const res = await adminRequest<Book>(path, method, body);
  if (res.ok && "data" in res && res.data) {
    const saved = res.data;
    useAdminStore.setState(({books}) => ({books: [saved, ...books.filter(book => book.id !== saved.id)]}));
  }
  return res;
}
export const addBook = (book: Omit<Book, "id">) => saveBook("/admin/books", "POST", book);
export const updateBook = (id: string, updates: Partial<Book>) => saveBook("/admin/books/" + id, "PUT", updates);
export const setProductStatus = (id: string, status: Book["status"]) => saveBook("/admin/books/" + id + "/status", "PATCH", {status});

async function saveCategory(id: string | null, method: string, body?: Omit<Category,"id">) {
  const res = await adminRequest<Category>("/admin/categories" + (id ? "/" + id : ""), method, body);
  if (res.ok) {
    const saved = "data" in res && res.data;
    useAdminStore.setState(({categories}) => ({categories: [
      ...categories.filter(category => category.id !== id), ...(saved ? [saved] : []),
    ]}));
  }
  return res;
}
export const addCategory = (data: Omit<Category,"id">) => saveCategory(null, "POST", data);
export const updateCategory = (id: string, data: Omit<Category,"id">) => saveCategory(id, "PUT", data);
export const deleteCategory = (id: string) => saveCategory(id, "DELETE");
