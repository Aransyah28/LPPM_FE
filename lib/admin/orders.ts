import type { PrototypeOrder } from "@/lib/admin/report-utils";
import { isWithinLocalDateRange } from "@/lib/format";
import type { Order } from "@/lib/types";

export const ADMIN_ORDERS_PAGE_SIZE = 15;
export type AdminOrderSortField =
  | "id"
  | "tanggal"
  | "pembeli"
  | "jumlah"
  | "total";

const SHORT_MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export function formatAdminOrderDate(isoStr: string): string {
  const d = new Date(isoStr);
  const day = String(d.getDate()).padStart(2, "0");
  return `${day} ${SHORT_MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatAdminOrderTime(isoStr: string): string {
  const d = new Date(isoStr);
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m} WIB`;
}

export function getAdminOrderBuyerName(order: Order): string {
  return order.customerName || order.address?.namaPenerima || "";
}

export function getAdminOrderTotalQty(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.qty, 0);
}

export interface FilterAdminOrdersOptions {
  searchQuery: string;
  startDate: string;
  endDate: string;
  sortField: AdminOrderSortField;
  sortDirection: "asc" | "desc";
}

export function filterAndSortAdminOrders(
  orders: Order[],
  options: FilterAdminOrdersOptions,
): Order[] {
  const { searchQuery, startDate, endDate, sortField, sortDirection } = options;
  const q = searchQuery.trim().toLowerCase();

  const filtered = orders.filter((order) => {
    if (q) {
      const matchId = order.id.toLowerCase().includes(q);
      const matchOrderNumber = (order.orderNumber || "")
        .toLowerCase()
        .includes(q);
      const matchName = getAdminOrderBuyerName(order).toLowerCase().includes(q);
      const matchEmail = (order.customerEmail || "").toLowerCase().includes(q);
      const matchProduct = (order.firstProductTitle || "")
        .toLowerCase()
        .includes(q);
      if (
        !matchId &&
        !matchOrderNumber &&
        !matchName &&
        !matchEmail &&
        !matchProduct
      ) {
        return false;
      }
    }

    if (startDate || endDate) {
      const orderTs = new Date(order.createdAt).getTime();
      if (!isWithinLocalDateRange(orderTs, startDate, endDate)) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    let comparison = 0;

    if (sortField === "id") {
      const codeA = a.orderNumber || a.id;
      const codeB = b.orderNumber || b.id;
      comparison = codeA.localeCompare(codeB, "id", { numeric: true });
    } else if (sortField === "tanggal") {
      comparison =
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    } else if (sortField === "pembeli") {
      comparison = getAdminOrderBuyerName(a).localeCompare(
        getAdminOrderBuyerName(b),
        "id",
      );
    } else if (sortField === "jumlah") {
      comparison = getAdminOrderTotalQty(a) - getAdminOrderTotalQty(b);
    } else if (sortField === "total") {
      comparison = a.total - b.total;
    }

    return sortDirection === "asc" ? comparison : -comparison;
  });
}

export function computeOrderDetailBreakdown(order: PrototypeOrder) {
  const itemsSubtotal = order.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const shippingFee = order.shippingFee ?? 0;
  const adminFee = order.adminFee ?? 0;
  const discountTotal = order.discountTotal ?? 0;
  const totalAmount =
    order.total ?? itemsSubtotal + shippingFee + adminFee - discountTotal;
  const residualAdjustment =
    totalAmount - (itemsSubtotal + shippingFee + adminFee - discountTotal);
  const totalQuantity = order.items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  const showShippingSection =
    order.status === "Menunggu Pengiriman" ||
    order.status === "Sedang Dikirim" ||
    order.status === "Selesai";

  return {
    itemsSubtotal,
    shippingFee,
    adminFee,
    discountTotal,
    totalAmount,
    residualAdjustment,
    totalQuantity,
    showShippingSection,
  };
}
