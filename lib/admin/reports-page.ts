import {
  REPORT_PERIOD_OPTIONS,
  REPORT_REFERENCE_DATE,
  resolveReportDateRange,
  type CategoryPerformanceRow,
  type OrderStatus,
  type ProductPerformanceRow,
  type ReportAnalytics,
  type ReportCatalogProduct,
  type ReportPeriodPreset,
} from "@/lib/admin/report-utils";

export type ReportOrderRecord = ReportAnalytics["filteredRecords"][number];

export type ProductPerfSortField =
  | "sales"
  | "units"
  | "title"
  | "category"
  | "unitPrice"
  | "contribution";

export type CategoryPerfSortField =
  | "category"
  | "unitsSold"
  | "totalSales"
  | "contribution";

export type ReportOrderSortField =
  | "id"
  | "date"
  | "buyer"
  | "payment"
  | "status"
  | "amount";

export type StoredReportFilter = {
  period: ReportPeriodPreset;
  customStart: string;
  customEnd: string;
};

export const REPORT_STORAGE_KEY = "upnvj-report-active-filters";
export const REPORT_DEFAULT_PAGE_SIZE = 15;

export const REPORT_PRODUCT_SORT_ITEMS = {
  sales: "Nilai Penjualan",
  units: "Unit Terjual",
  title: "Nama A–Z",
} as const;

export function getDefaultReportFilter(): StoredReportFilter {
  return {
    period: "30-hari",
    customStart: resolveReportDateRange("30-hari", "", "").startDate,
    customEnd: REPORT_REFERENCE_DATE,
  };
}

export function loadStoredReportFilters(): StoredReportFilter {
  try {
    const raw = sessionStorage.getItem(REPORT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredReportFilter>;
      if (parsed.period) {
        return {
          period: parsed.period,
          customStart:
            parsed.customStart ||
            resolveReportDateRange("30-hari", "", "").startDate,
          customEnd: parsed.customEnd || REPORT_REFERENCE_DATE,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultReportFilter();
}

export function saveStoredReportFilters(payload: StoredReportFilter): void {
  try {
    sessionStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function getActivePeriodLabel(period: ReportPeriodPreset): string {
  if (period === "kustom") return "Custom";
  return (
    REPORT_PERIOD_OPTIONS.find((item) => item.value === period)?.label ??
    "30 Hari Terakhir"
  );
}

export function filterAndSortReportProducts(
  items: ProductPerformanceRow[],
  query: string,
  sortField: ProductPerfSortField,
  sortDir: "asc" | "desc",
): ProductPerformanceRow[] {
  const q = query.trim().toLowerCase();
  const filtered = items.filter(
    (item) =>
      !q ||
      item.title.toLowerCase().includes(q) ||
      (item.author || "").toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.isbn.toLowerCase().includes(q),
  );

  return [...filtered].sort((a, b) => {
    let cmp = 0;
    if (sortField === "units") {
      cmp = a.unitsSold - b.unitsSold || a.totalSales - b.totalSales;
    } else if (sortField === "title") {
      cmp = a.title.localeCompare(b.title, "id");
    } else if (sortField === "category") {
      cmp = a.category.localeCompare(b.category, "id");
    } else if (sortField === "unitPrice") {
      cmp = a.unitPrice - b.unitPrice;
    } else if (sortField === "contribution") {
      cmp = a.contributionPct - b.contributionPct;
    } else {
      cmp = a.totalSales - b.totalSales || a.unitsSold - b.unitsSold;
    }
    if (cmp === 0) cmp = a.title.localeCompare(b.title, "id");
    return sortDir === "asc" ? cmp : -cmp;
  });
}

export function sortReportCategories(
  items: CategoryPerformanceRow[],
  sortField: CategoryPerfSortField,
  sortDir: "asc" | "desc",
): CategoryPerformanceRow[] {
  return [...items].sort((a, b) => {
    let cmp = 0;
    if (sortField === "category") {
      cmp = a.category.localeCompare(b.category, "id");
    } else if (sortField === "unitsSold") {
      cmp = a.unitsSold - b.unitsSold;
    } else if (sortField === "contribution") {
      cmp = a.contributionPct - b.contributionPct;
    } else {
      cmp = a.totalSales - b.totalSales;
    }
    if (cmp === 0) cmp = a.category.localeCompare(b.category, "id");
    return sortDir === "asc" ? cmp : -cmp;
  });
}

export function filterAndSortReportOrders(
  records: ReportOrderRecord[],
  selectedStatusFilter: "Semua" | OrderStatus,
  orderSearch: string,
  sortField: ReportOrderSortField,
  sortDir: "asc" | "desc",
): ReportOrderRecord[] {
  const q = orderSearch.trim().toLowerCase();
  const filtered = records.filter((rec) => {
    const matchesStatus =
      selectedStatusFilter === "Semua" || rec.order.status === selectedStatusFilter;
    const matchesQuery =
      !q ||
      rec.order.id.toLowerCase().includes(q) ||
      (rec.order.orderNumber || "").toLowerCase().includes(q) ||
      rec.order.buyer.name.toLowerCase().includes(q) ||
      rec.order.buyer.email.toLowerCase().includes(q) ||
      rec.order.items.some((item) => item.title.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  return [...filtered].sort((a, b) => {
    let cmp = 0;
    if (sortField === "id") {
      cmp = a.order.id.localeCompare(b.order.id, "id", { numeric: true });
    } else if (sortField === "date") {
      cmp =
        new Date(a.basisTimestamp).getTime() - new Date(b.basisTimestamp).getTime();
    } else if (sortField === "buyer") {
      cmp = a.order.buyer.name.localeCompare(b.order.buyer.name, "id");
    } else if (sortField === "payment") {
      cmp = a.order.payment.status.localeCompare(b.order.payment.status, "id");
    } else if (sortField === "status") {
      cmp = a.order.status.localeCompare(b.order.status, "id");
    } else if (sortField === "amount") {
      cmp = a.totalAmount - b.totalAmount;
    }
    return sortDir === "asc" ? cmp : -cmp;
  });
}

export function findMatchingCatalogProduct(
  selected: ProductPerformanceRow | null,
  products: ReportCatalogProduct[],
): ReportCatalogProduct | null {
  if (!selected) return null;
  return (
    products.find(
      (p) =>
        p.id === selected.productId ||
        p.title.toLowerCase() === selected.title.toLowerCase(),
    ) ?? null
  );
}

export function findSelectedProductOrders(
  selected: ProductPerformanceRow | null,
  filteredRecords: ReportOrderRecord[],
): ReportOrderRecord[] {
  if (!selected) return [];
  return filteredRecords.filter((rec) =>
    selected.relatedOrderIds.includes(rec.order.id),
  );
}
