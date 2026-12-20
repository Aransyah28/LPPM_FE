"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { getAuthToken } from "@/lib/api";
import { trackBookSignal } from "@/lib/shop/recommendations";
import type { Book } from "@/lib/types";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore } from "@/stores/cart-store";

export function useAddToCart() {
  const router = useRouter();
  const currentUserId = useAuthStore((state) => state.currentUserId);
  const addItem = useCartStore((state) => state.addItem);

  return async (book: Book, notifySuccess = false) => {
    if (!currentUserId || !getAuthToken()) {
      toast.info("Silakan masuk terlebih dahulu untuk menambahkan buku ke keranjang.");
      router.push("/login");
      return false;
    }

    const result = await addItem(book);
    if (result.ok) {
      trackBookSignal("cart", book.id);
      if (notifySuccess) toast.success(result.message);
      return true;
    }

    toast.error(result.message);
    return false;
  };
}
