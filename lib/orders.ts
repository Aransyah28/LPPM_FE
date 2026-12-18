"use client";

import { apiRequest, getAuthToken, type ApiResponse } from "@/lib/api";
import type { Order } from "@/lib/types";

export async function fetchMyOrders(accountId: string | null, signal: AbortSignal): Promise<ApiResponse<Order[]>> {
  const token = getAuthToken();
  if (!accountId || !token) return { ok: false, status: 401 };

  // Use the same session for every page so a session change cannot mix accounts.
  const loadPage = (page: number) => apiRequest<Order[]>(`/orders?limit=100&page=${page}`, { signal, cache: "no-store" }, token);
  const first = await loadPage(1);
  if (!first.ok || !first.data) return first;

  const orders = [...first.data];
  for (let page = 2; page <= (first.meta?.totalPages ?? 1); page++) {
    const next = await loadPage(page);
    if (!next.ok || !next.data) return next;
    orders.push(...next.data);
  }
  return { ...first, data: orders };
}

export function fetchOrder(orderId: string, signal: AbortSignal): Promise<ApiResponse<Order>> {
  if (!orderId) return Promise.resolve({ ok: false, status: 404 });
  return apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}`, { signal, cache: "no-store" });
}
