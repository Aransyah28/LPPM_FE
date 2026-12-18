"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { apiRequest, type ApiResponse } from "@/lib/api";
import { CHECKOUT_PAYMENT_METHOD } from "@/lib/shop/checkout";
import type { Address, CartItem, Order } from "@/lib/types";

type OrderState = {
  checkoutAddress: Address | null;
  setCheckoutAddress: (address: Address) => void;
  createPendingOrder: (payload: {
    items: CartItem[];
    address?: Address;
    isSavedAddress?: boolean;
  }) => Promise<Order | null>;
  markOrderPaid: (orderId: string) => Promise<ApiResponse<Order>>;
  clearCheckout: () => void;
};

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      checkoutAddress: null,
      setCheckoutAddress: (address) => set({ checkoutAddress: address }),
      createPendingOrder: async ({ items, address: overrideAddress, isSavedAddress }) => {
        const address = overrideAddress ?? get().checkoutAddress;
        if (!address || items.length === 0) return null;

        const addressPayload =
          isSavedAddress === false
            ? {
                address: {
                  namaPenerima: address.namaPenerima,
                  telepon: address.telepon,
                  alamatLengkap: address.alamatLengkap,
                  provinsi: address.provinsi,
                  kota: address.kota,
                  kodePos: address.kodePos,
                },
              }
            : { addressId: address.id };

        const res = await apiRequest<Order>("/orders", {
          method: "POST",
          body: JSON.stringify({
            ...addressPayload,
            paymentMethod: CHECKOUT_PAYMENT_METHOD,
            items: items.map((i) => ({ bookId: i.bookId, qty: i.qty })),
          }),
        });

        return res.ok ? res.data ?? null : null;
      },
      markOrderPaid: (orderId) => apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}/pay`, {
        method: "POST",
      }),
      clearCheckout: () => set({ checkoutAddress: null }),
    }),
    {
      name: "lppm-order-v2",
      storage: createJSONStorage(() => localStorage),
      version: 2,
      // Keep the current checkout address while dropping old payment selections and demo orders.
      migrate: (stored, version) => ({
        checkoutAddress: version === 1 ? (stored as { checkoutAddress?: Address } | null)?.checkoutAddress ?? null : null,
      }),
      partialize: ({ checkoutAddress }) => ({ checkoutAddress }),
    },
  ),
);
