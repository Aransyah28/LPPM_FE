"use client";

import { useMemo, useState } from "react";

import { useAdminReport } from "@/hooks/use-admin-report";
import {
  buildBestSellingProductRows,
  buildLatestPublishedProductRows,
  dashboardShiftDate,
  getFirstOrderDate,
  getPublishedPercentageLabel,
  sortRecentDashboardOrders,
  type DashboardOrderSortField,
  type DashboardPeriod,
  type ProductPerformanceTab,
} from "@/lib/admin/dashboard";
import {
  REPORT_REFERENCE_DATE,
  buildReportAnalytics,
  formatDateRangeLabel,
} from "@/lib/admin/report-utils";

export function useAdminDashboard() {
  const { products, categories, orders } = useAdminReport();

  const [period, setPeriod] = useState<DashboardPeriod>(30);
  const [productTab, setProductTab] = useState<ProductPerformanceTab>("bestseller");
  const [orderSortField, setOrderSortField] = useState<DashboardOrderSortField>("date");
  const [orderSortDir, setOrderSortDir] = useState<"asc" | "desc">("desc");

  const startDate = dashboardShiftDate(REPORT_REFERENCE_DATE, -(period - 1));
  const endDate = REPORT_REFERENCE_DATE;
  const dateRangeLabel = formatDateRangeLabel(startDate, endDate);

  const periodAnalytics = useMemo(
    () => buildReportAnalytics(orders, products, categories, startDate, endDate),
    [orders, products, categories, startDate, endDate],
  );

  const allTimeAnalytics = useMemo(
    () =>
      buildReportAnalytics(
        orders,
        products,
        categories,
        getFirstOrderDate(orders),
        REPORT_REFERENCE_DATE,
      ),
    [orders, products, categories],
  );

  const publishedProducts = useMemo(
    () => products.filter((p) => p.status === "Published"),
    [products],
  );
  const pendingPayments = useMemo(
    () => orders.filter((o) => o.payment.status === "Belum dibayar"),
    [orders],
  );

  const recentOrders = useMemo(
    () => sortRecentDashboardOrders(orders, orderSortField, orderSortDir),
    [orders, orderSortField, orderSortDir],
  );

  function handleSortOrders(key: string) {
    const field = key as DashboardOrderSortField;
    if (orderSortField === field) {
      setOrderSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setOrderSortField(field);
      setOrderSortDir(field === "date" || field === "total" ? "desc" : "asc");
    }
  }

  const bestSellingProductRows = useMemo(
    () => buildBestSellingProductRows(allTimeAnalytics.productPerformance, products),
    [allTimeAnalytics, products],
  );

  const latestPublishedProductRows = useMemo(
    () =>
      buildLatestPublishedProductRows(
        publishedProducts,
        allTimeAnalytics.productPerformance,
      ),
    [publishedProducts, allTimeAnalytics],
  );

  const activeProductRows =
    productTab === "bestseller" ? bestSellingProductRows : latestPublishedProductRows;

  return {
    period,
    setPeriod,
    dateRangeLabel,
    periodAnalytics,
    productTab,
    setProductTab,
    orderSortField,
    orderSortDir,
    handleSortOrders,
    recentOrders,
    bestSellingProductRows,
    latestPublishedProductRows,
    activeProductRows,
    kpis: {
      totalProducts: products.length,
      publishedProducts: publishedProducts.length,
      publishedPercentLabel: getPublishedPercentageLabel(
        publishedProducts.length,
        products.length,
      ),
      totalOrders: orders.length,
      totalVerifiedSales: allTimeAnalytics.summary.totalSales,
      pendingPaymentsCount: pendingPayments.length,
    },
  };
}
