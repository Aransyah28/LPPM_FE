"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { useDateRangeFilter } from "@/hooks/admin/use-date-range-filter";
import { toReportOrder, useAdminReport } from "@/hooks/use-admin-report";
import {
  ADMIN_ORDERS_PAGE_SIZE,
  computeOrderDetailBreakdown,
  filterAndSortAdminOrders,
  type AdminOrderSortField,
} from "@/lib/admin/orders";
import { useAdminStore } from "@/stores/admin-store";

export function useAdminOrdersList() {
  const orders = useAdminStore((state) => state.orders);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [sortField, setSortField] = useState<AdminOrderSortField>("tanggal");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(ADMIN_ORDERS_PAGE_SIZE);

  const dateFilter = useDateRangeFilter(() => setCurrentPage(1));

  const filteredOrders = useMemo(
    () =>
      filterAndSortAdminOrders(orders, {
        searchQuery,
        startDate: dateFilter.startDate,
        endDate: dateFilter.endDate,
        sortField,
        sortDirection,
      }),
    [
      orders,
      searchQuery,
      dateFilter.startDate,
      dateFilter.endDate,
      sortField,
      sortDirection,
    ],
  );

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  function handleSearchChange(val: string) {
    setSearchQuery(val);
    setCurrentPage(1);
  }

  function handleSort(key: string) {
    const field = key as AdminOrderSortField;
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection(field === "tanggal" || field === "total" ? "desc" : "asc");
    }
    setCurrentPage(1);
  }

  function handlePageSizeChange(next: number) {
    setPageSize(next);
    setCurrentPage(1);
  }

  function handleResetFilter() {
    setSearchQuery("");
    setSearchResetKey((k) => k + 1);
    dateFilter.resetDateRange();
    setCurrentPage(1);
  }

  const hasActiveFilter = Boolean(
    searchQuery.trim() || dateFilter.activeFilterCount > 0,
  );

  return {
    searchQuery,
    searchResetKey,
    sortField,
    sortDirection,
    currentPage: safePage,
    setCurrentPage,
    pageSize,
    totalPages,
    totalFilteredCount: filteredOrders.length,
    paginatedOrders,
    hasActiveFilter,
    dateFilter,
    handleSearchChange,
    handleSort,
    handlePageSizeChange,
    handleResetFilter,
  };
}

export function useAdminOrderDetail(orderId: string) {
  const searchParams = useSearchParams();
  const fromReports = searchParams.get("from") === "reports";

  const row = useAdminStore((state) =>
    state.orders.find(
      (item) => item.orderNumber === orderId || item.id === orderId,
    ),
  );
  useAdminReport();
  const order = useMemo(() => (row ? toReportOrder(row) : undefined), [row]);
  const breakdown = useMemo(
    () => (order ? computeOrderDetailBreakdown(order) : null),
    [order],
  );

  const [expandedSections, setExpandedSections] = useState({
    shipping: true,
    products: true,
    payment: true,
    buyer: true,
  });

  function toggleSection(section: keyof typeof expandedSections) {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  }

  return {
    fromReports,
    order,
    breakdown,
    expandedSections,
    toggleSection,
  };
}
