"use client";

import { useEffect, useMemo, useState } from "react";

import { useAdminReport } from "@/hooks/use-admin-report";
import {
  REPORT_DEFAULT_PAGE_SIZE,
  filterAndSortReportOrders,
  filterAndSortReportProducts,
  findMatchingCatalogProduct,
  findSelectedProductOrders,
  getActivePeriodLabel,
  getDefaultReportFilter,
  loadStoredReportFilters,
  saveStoredReportFilters,
  sortReportCategories,
  type CategoryPerfSortField,
  type ProductPerfSortField,
  type ReportOrderSortField,
} from "@/lib/admin/reports-page";
import {
  buildReportAnalytics,
  formatDateRangeLabel,
  resolveReportDateRange,
  type OrderStatus,
  type ProductPerformanceRow,
  type ReportPeriodPreset,
} from "@/lib/admin/report-utils";

export function useAdminReports() {
  const { orders, products, categories } = useAdminReport();
  const initialFilter = useMemo(() => loadStoredReportFilters(), []);

  const [period, setPeriod] = useState<ReportPeriodPreset>(initialFilter.period);
  const [customStart, setCustomStart] = useState(initialFilter.customStart);
  const [customEnd, setCustomEnd] = useState(initialFilter.customEnd);
  const [periodFilterOpen, setPeriodFilterOpen] = useState(false);

  const [productQuery, setProductQuery] = useState("");
  const [productSort, setProductSort] = useState<ProductPerfSortField>("sales");
  const [productSortDir, setProductSortDir] = useState<"asc" | "desc">("desc");

  const [categorySort, setCategorySort] =
    useState<CategoryPerfSortField>("totalSales");
  const [categorySortDir, setCategorySortDir] = useState<"asc" | "desc">("desc");

  const [orderSort, setOrderSort] = useState<ReportOrderSortField>("date");
  const [orderSortDir, setOrderSortDir] = useState<"asc" | "desc">("desc");

  const [selectedStatusFilter, setSelectedStatusFilter] = useState<
    "Semua" | OrderStatus
  >("Semua");
  const [orderSearch, setOrderSearch] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [orderPage, setOrderPage] = useState(1);
  const [orderPageSize, setOrderPageSize] = useState(REPORT_DEFAULT_PAGE_SIZE);
  const [selectedProductModal, setSelectedProductModal] =
    useState<ProductPerformanceRow | null>(null);

  useEffect(() => {
    saveStoredReportFilters({ period, customStart, customEnd });
  }, [period, customStart, customEnd]);

  const { startDate, endDate } = useMemo(
    () => resolveReportDateRange(period, customStart, customEnd),
    [period, customStart, customEnd],
  );

  const analytics = useMemo(
    () => buildReportAnalytics(orders, products, categories, startDate, endDate),
    [startDate, endDate, orders, products, categories],
  );

  const activePeriodLabel = getActivePeriodLabel(period);
  const dateRangeLabel = formatDateRangeLabel(startDate, endDate);
  const hasNonDefaultReportFilter = period !== "30-hari";

  function handlePeriodSelect(nextPeriod: ReportPeriodPreset) {
    if (nextPeriod === "kustom" && period !== "kustom") {
      setCustomStart(startDate);
      setCustomEnd(endDate);
    }
    setPeriod(nextPeriod);
    setOrderPage(1);
    if (nextPeriod !== "kustom") setPeriodFilterOpen(false);
  }

  function handleCustomStartChange(val: string | undefined) {
    if (!val) return;
    setCustomStart(val);
    setPeriod("kustom");
    setOrderPage(1);
  }

  function handleCustomEndChange(val: string | undefined) {
    if (!val) return;
    setCustomEnd(val);
    setPeriod("kustom");
    setOrderPage(1);
  }

  function handleResetReportFilters() {
    const defaults = getDefaultReportFilter();
    setPeriod(defaults.period);
    setCustomStart(defaults.customStart);
    setCustomEnd(defaults.customEnd);
    setSelectedStatusFilter("Semua");
    setOrderSearch("");
    setSearchResetKey((k) => k + 1);
    setOrderPage(1);
    setPeriodFilterOpen(false);
  }

  const visibleProducts = useMemo(
    () =>
      filterAndSortReportProducts(
        analytics.productPerformance,
        productQuery,
        productSort,
        productSortDir,
      ),
    [analytics.productPerformance, productQuery, productSort, productSortDir],
  );

  const sortedCategories = useMemo(
    () =>
      sortReportCategories(
        analytics.categoryPerformance,
        categorySort,
        categorySortDir,
      ),
    [analytics.categoryPerformance, categorySort, categorySortDir],
  );

  const filteredOrderRecords = useMemo(
    () =>
      filterAndSortReportOrders(
        analytics.filteredRecords,
        selectedStatusFilter,
        orderSearch,
        orderSort,
        orderSortDir,
      ),
    [
      analytics.filteredRecords,
      selectedStatusFilter,
      orderSearch,
      orderSort,
      orderSortDir,
    ],
  );

  function handleProductSortSelect(val: string | null) {
    const nextSort = (val || "sales") as "sales" | "units" | "title";
    setProductSort(nextSort);
    setProductSortDir(nextSort === "title" ? "asc" : "desc");
  }

  function handleSortProduct(key: string) {
    const field = key as ProductPerfSortField;
    if (productSort === field) {
      setProductSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setProductSort(field);
      setProductSortDir(field === "title" || field === "category" ? "asc" : "desc");
    }
  }

  function handleSortCategory(key: string) {
    const field = key as CategoryPerfSortField;
    if (categorySort === field) {
      setCategorySortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setCategorySort(field);
      setCategorySortDir(field === "category" ? "asc" : "desc");
    }
  }

  function handleSortOrder(key: string) {
    const field = key as ReportOrderSortField;
    if (orderSort === field) {
      setOrderSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setOrderSort(field);
      setOrderSortDir(field === "date" || field === "amount" ? "desc" : "asc");
    }
    setOrderPage(1);
  }

  function handleStatusFilterChange(nextStatus: "Semua" | OrderStatus) {
    setSelectedStatusFilter(nextStatus);
    setOrderPage(1);
  }

  function handleOrderSearchChange(val: string) {
    setOrderSearch(val);
    setOrderPage(1);
  }

  function handleOrderPageSizeChange(next: number) {
    setOrderPageSize(next);
    setOrderPage(1);
  }

  function openProductDetailByTitle(title: string) {
    const found = analytics.productPerformance.find(
      (row) => row.title.toLowerCase() === title.toLowerCase(),
    );
    if (found) setSelectedProductModal(found);
  }

  const totalOrderPages = Math.max(
    1,
    Math.ceil(filteredOrderRecords.length / orderPageSize),
  );
  const safeOrderPage = Math.min(orderPage, totalOrderPages);
  const paginatedOrderRecords = filteredOrderRecords.slice(
    (safeOrderPage - 1) * orderPageSize,
    safeOrderPage * orderPageSize,
  );

  const selectedCatalogProduct = findMatchingCatalogProduct(
    selectedProductModal,
    products,
  );
  const selectedProductOrders = findSelectedProductOrders(
    selectedProductModal,
    analytics.filteredRecords,
  );

  return {
    products,
    analytics,
    period,
    customStart,
    customEnd,
    periodFilterOpen,
    setPeriodFilterOpen,
    activePeriodLabel,
    dateRangeLabel,
    hasNonDefaultReportFilter,
    handlePeriodSelect,
    handleCustomStartChange,
    handleCustomEndChange,
    handleResetReportFilters,
    productQuery,
    setProductQuery,
    productSort,
    productSortDir,
    handleProductSortSelect,
    handleSortProduct,
    visibleProducts,
    categorySort,
    categorySortDir,
    handleSortCategory,
    sortedCategories,
    orderSort,
    orderSortDir,
    handleSortOrder,
    selectedStatusFilter,
    handleStatusFilterChange,
    orderSearch,
    handleOrderSearchChange,
    searchResetKey,
    orderPage: safeOrderPage,
    setOrderPage,
    orderPageSize,
    handleOrderPageSizeChange,
    totalOrderPages,
    filteredOrderRecordsCount: filteredOrderRecords.length,
    paginatedOrderRecords,
    selectedProductModal,
    setSelectedProductModal,
    selectedCatalogProduct,
    selectedProductOrders,
    openProductDetailByTitle,
  };
}
