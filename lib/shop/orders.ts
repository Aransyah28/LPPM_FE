import { apiRequest, getAuthToken, type ApiResponse } from "@/lib/api";
import type { Order, OrderStatus } from "@/lib/types";

export const BUYER_ORDER_STATUS_LABELS = {
  pending_payment: "Menunggu pembayaran",
  paid: "Lunas",
  menunggu_pengiriman: "Menunggu pengiriman",
  sedang_dikirim: "Sedang dikirim",
  selesai: "Selesai",
  gagal: "Gagal",
} as const;

export function normalizeBuyerOrderStatus(status: OrderStatus) {
  return status === "menunggu_pembayaran" ? "pending_payment" : status;
}

export function isPendingPaymentStatus(status: OrderStatus): boolean {
  return status === "pending_payment" || status === "menunggu_pembayaran";
}

export function isPaidOrderStatus(status: OrderStatus): boolean {
  return ["paid", "menunggu_pengiriman", "sedang_dikirim", "selesai"].includes(status);
}

export function filterBuyerOrders(
  orders: Order[],
  keyword: string,
  statusFilter: string,
): Order[] {
  const query = keyword.trim().toLowerCase();
  return orders.filter(
    (order) =>
      (statusFilter === "all" || normalizeBuyerOrderStatus(order.status) === statusFilter) &&
      (!query ||
        [order.orderNumber, order.id, ...order.items.map((item) => item.judul)].some((value) =>
          value?.toLowerCase().includes(query),
        )),
  );
}

export async function fetchMyOrders(
  accountId: string | null,
  signal: AbortSignal,
): Promise<ApiResponse<Order[]>> {
  const token = getAuthToken();
  if (!accountId || !token) return { ok: false, status: 401 };

  // Use the same session for every page so a session change cannot mix accounts.
  const loadPage = (page: number) =>
    apiRequest<Order[]>(
      `/orders?limit=100&page=${page}`,
      { signal, cache: "no-store" },
      token,
    );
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
  return apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}`, {
    signal,
    cache: "no-store",
  });
}
