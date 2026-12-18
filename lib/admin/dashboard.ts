import type {
  ProductPerformanceRow,
  PrototypeOrder,
  ReportCatalogProduct,
} from "@/lib/admin/report-utils";
import { REPORT_REFERENCE_DATE } from "@/lib/admin/report-utils";

export type DashboardPeriod = 7 | 30 | 90;
export type ProductPerformanceTab = "bestseller" | "latest";
export type DashboardOrderSortField = "id" | "buyer" | "date" | "total" | "payment";

export interface DashboardProductRowItem {
  id: string | number;
  product: ReportCatalogProduct;
  statusLabel: "Dipublikasikan" | "Diarsipkan" | "Draft";
  unitsSold: number;
  totalSales: number;
  updated: string;
}

export const DASHBOARD_PERIOD_OPTIONS: readonly DashboardPeriod[] = [7, 30, 90];

export function dashboardShiftDate(isoDate: string, offset: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

export function formatDashboardDate(value: string): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

export function getDashboardOrderTotal(order: PrototypeOrder): number {
  return (
    order.total ??
    order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  );
}

export function toProductStatusLabel(status: ReportCatalogProduct["status"]) {
  if (status === "Published") return "Dipublikasikan" as const;
  if (status === "Archived") return "Diarsipkan" as const;
  return "Draft" as const;
}

export function getOrderFulfillmentLabel(status: PrototypeOrder["status"]): string {
  if (status === "Selesai") return "Paket diterima pembeli";
  if (status === "Sedang Dikirim") return "Dalam perjalanan ke hub tujuan";
  if (status === "Menunggu Pengiriman") return "Menunggu penjemputan ekspedisi";
  return "Belum diproses";
}

export function getFirstOrderDate(orders: PrototypeOrder[]): string {
  return orders.reduce(
    (first, order) =>
      order.orderedAt.slice(0, 10) < first ? order.orderedAt.slice(0, 10) : first,
    REPORT_REFERENCE_DATE,
  );
}

export function getPublishedPercentageLabel(
  publishedCount: number,
  totalCount: number,
): string {
  if (!totalCount) return "0%";
  return `${Math.round((publishedCount / totalCount) * 100)}% dari total produk`;
}

export function sortRecentDashboardOrders(
  orders: PrototypeOrder[],
  sortField: DashboardOrderSortField,
  sortDir: "asc" | "desc",
): PrototypeOrder[] {
  const latest = [...orders]
    .sort((a, b) => b.orderedAt.localeCompare(a.orderedAt))
    .slice(0, 6);

  return [...latest].sort((a, b) => {
    let cmp = 0;
    if (sortField === "id") {
      cmp = (a.orderNumber || a.id).localeCompare(b.orderNumber || b.id, "id", {
        numeric: true,
      });
    } else if (sortField === "buyer") {
      cmp = a.buyer.name.localeCompare(b.buyer.name, "id");
    } else if (sortField === "date") {
      cmp = a.orderedAt.localeCompare(b.orderedAt);
    } else if (sortField === "total") {
      cmp = getDashboardOrderTotal(a) - getDashboardOrderTotal(b);
    } else if (sortField === "payment") {
      cmp = a.payment.status.localeCompare(b.payment.status, "id");
    }
    return sortDir === "asc" ? cmp : -cmp;
  });
}

export function buildBestSellingProductRows(
  productPerformance: ProductPerformanceRow[],
  products: ReportCatalogProduct[],
): DashboardProductRowItem[] {
  return productPerformance
    .filter((item) => item.unitsSold > 0)
    .slice(0, 5)
    .flatMap((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return [];
      return [
        {
          id: product.id,
          product,
          statusLabel: toProductStatusLabel(product.status),
          unitsSold: item.unitsSold,
          totalSales: item.totalSales,
          updated: product.updated || "",
        },
      ];
    });
}

export function buildLatestPublishedProductRows(
  publishedProducts: ReportCatalogProduct[],
  productPerformance: ProductPerformanceRow[],
): DashboardProductRowItem[] {
  return [...publishedProducts]
    .sort((a, b) => (b.updated || "").localeCompare(a.updated || ""))
    .slice(0, 5)
    .map((product) => {
      const performance = productPerformance.find((item) => item.productId === product.id);
      return {
        id: product.id,
        product,
        statusLabel: toProductStatusLabel(product.status),
        unitsSold: performance?.unitsSold ?? 0,
        totalSales: performance?.totalSales ?? 0,
        updated: product.updated || "",
      };
    });
}
