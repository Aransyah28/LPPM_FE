"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { fetchMyOrders, filterBuyerOrders } from "@/lib/shop/orders";
import { useAuthStore } from "@/stores/auth-store";

export function useOrdersPage() {
  const params = useSearchParams();
  const accountId = useAuthStore((state) => state.currentUserId);
  const { response, retry } = useCatalogRequest(accountId, fetchMyOrders, {
    refreshOnFocus: true,
  });
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("all");
  const highlighted = params.get("orderId");

  const orders = useMemo(() => response?.data ?? [], [response]);
  const filteredOrders = useMemo(
    () => filterBuyerOrders(orders, keyword, status),
    [orders, keyword, status],
  );

  const resetFilters = () => {
    setKeyword("");
    setStatus("all");
  };

  return {
    response,
    retry,
    orders,
    filteredOrders,
    keyword,
    setKeyword,
    status,
    setStatus,
    highlighted,
    resetFilters,
  };
}
