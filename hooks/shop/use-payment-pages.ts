"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { buildCheckoutSummaryFromOrder } from "@/lib/shop/checkout";
import { fetchOrder, isPaidOrderStatus, isPendingPaymentStatus } from "@/lib/shop/orders";
import { useOrderStore } from "@/stores/order-store";

export function useVaPaymentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const markOrderPaid = useOrderStore((state) => state.markOrderPaid);
  const clearCheckout = useOrderStore((state) => state.clearCheckout);
  const [isConfirming, setIsConfirming] = useState(false);

  const orderId = searchParams.get("orderId") ?? "";
  const { response } = useCatalogRequest(orderId, fetchOrder);
  const order = response?.ok ? response.data : undefined;

  const isWaitingPayment = Boolean(order && isPendingPaymentStatus(order.status));
  const summary = order ? buildCheckoutSummaryFromOrder(order) : null;

  const copyVa = async () => {
    if (!order?.vaNumber) return;
    await navigator.clipboard.writeText(order.vaNumber);
    toast.success("Nomor VA berhasil disalin.");
  };

  const confirmPaid = async () => {
    if (!order || isConfirming) return;
    setIsConfirming(true);
    const result = await markOrderPaid(order.id);
    if (!result.ok) {
      setIsConfirming(false);
      toast.error(result.message ?? "Pembayaran belum bisa dikonfirmasi.");
      return;
    }
    clearCheckout();
    router.push(`/payment/success?orderId=${encodeURIComponent(order.id)}`);
  };

  return {
    orderId,
    isLoading: !response && Boolean(orderId),
    order,
    isWaitingPayment,
    summary,
    isConfirming,
    copyVa,
    confirmPaid,
  };
}

export function usePaymentSuccessPage() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") ?? "";
  const { response } = useCatalogRequest(orderId, fetchOrder);
  const order = response?.ok ? response.data : undefined;

  const isPaidOrder = Boolean(order && isPaidOrderStatus(order.status));
  const summary = order ? buildCheckoutSummaryFromOrder(order) : null;

  return {
    orderId,
    isLoading: !response && Boolean(orderId),
    order,
    isPaidOrder,
    summary,
  };
}
