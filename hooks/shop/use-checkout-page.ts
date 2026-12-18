"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { useCatalogRequest } from "@/hooks/use-catalog-request";
import { addressSchema, hasShippingDetails, type AddressInput } from "@/lib/shop/address";
import { fetchPublishedBooks } from "@/lib/shop/catalog";
import { buildCheckoutSummaryFromCart, mergeBookLookup } from "@/lib/shop/checkout";
import type { Address } from "@/lib/types";
import { useAuthStore } from "@/stores/auth-store";
import { useCartStore, useSelectedCartItems } from "@/stores/cart-store";
import { useCatalogStore } from "@/stores/catalog-store";
import { useOrderStore } from "@/stores/order-store";

export function useCheckoutPage() {
  const router = useRouter();
  const { response } = useCatalogRequest(null, fetchPublishedBooks);
  const user = useAuthStore((state) => state.getCurrentUser());
  const updateAddress = useAuthStore((state) => state.updateAddress);
  const items = useSelectedCartItems();
  const consumeOrderedItems = useCartStore((state) => state.consumeOrderedItems);
  const cachedBooks = useCatalogStore((state) => state.books);
  const setCheckoutAddress = useOrderStore((state) => state.setCheckoutAddress);
  const createPendingOrder = useOrderStore((state) => state.createPendingOrder);

  const alamatList = user?.alamatList ?? [];
  const hasSavedAddresses = alamatList.length > 0;

  const [addressMode, setAddressMode] = useState<"saved" | "manual">(
    hasSavedAddresses ? "saved" : "manual",
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    alamatList[0]?.id ?? null,
  );
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [isEditSheetOpen, setIsEditSheetOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  const manualForm = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      namaPenerima: user?.nama ?? "",
      telepon: "",
      alamatLengkap: "",
      provinsi: "",
      kota: "",
      kodePos: "",
    },
  });

  const editForm = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      namaPenerima: "",
      telepon: "",
      alamatLengkap: "",
      provinsi: "",
      kota: "",
      kodePos: "",
    },
  });

  useEffect(() => {
    if (items.length === 0 && !isSubmittingOrder) {
      router.replace("/cart");
    }
  }, [isSubmittingOrder, items.length, router]);

  useEffect(() => {
    if (isEditSheetOpen && editingAddress) {
      editForm.reset({
        namaPenerima: editingAddress.namaPenerima,
        telepon: editingAddress.telepon,
        alamatLengkap: editingAddress.alamatLengkap,
        provinsi: editingAddress.provinsi,
        kota: editingAddress.kota,
        kodePos: editingAddress.kodePos,
      });
    }
  }, [isEditSheetOpen, editingAddress, editForm]);

  const booksById = useMemo(
    () => mergeBookLookup(cachedBooks, response?.data),
    [cachedBooks, response?.data],
  );

  const summary = useMemo(
    () => buildCheckoutSummaryFromCart(items, booksById),
    [items, booksById],
  );

  const handleOpenEditSheet = (address: Address) => {
    setEditingAddress(address);
    setIsEditSheetOpen(true);
  };

  const handleSelectSavedAddress = (addressId: string) => {
    setSelectedAddressId(addressId);
    setAddressMode("saved");
  };

  const onEditSubmit = async (values: AddressInput) => {
    if (!editingAddress) return;
    const result = await updateAddress({ ...values, id: editingAddress.id });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    setIsEditSheetOpen(false);
  };

  const submitOrder = async (address: Address, isSavedAddress: boolean) => {
    setIsSubmittingOrder(true);
    setCheckoutAddress(address);

    const order = await createPendingOrder({
      items,
      address,
      isSavedAddress,
    });

    if (!order) {
      setIsSubmittingOrder(false);
      toast.error("Pesanan gagal dibuat. Periksa kembali alamat pengiriman Anda.");
      return;
    }

    await consumeOrderedItems(order.items);
    router.push(`/payment/virtual-account?orderId=${encodeURIComponent(order.id)}`);
  };

  const handleCheckout = () => {
    if (isSubmittingOrder) return;

    if (addressMode === "saved") {
      const addr = alamatList.find((candidate) => candidate.id === selectedAddressId);
      if (!addr) {
        toast.error("Pilih alamat pengiriman terlebih dahulu.");
        return;
      }
      if (!hasShippingDetails(addr)) {
        handleOpenEditSheet(addr);
        return;
      }
      void submitOrder(addr, true);
      return;
    }

    void manualForm.handleSubmit((values) => {
      const address: Address = { id: crypto.randomUUID(), ...values };
      void submitOrder(address, false);
    })();
  };

  return {
    user,
    alamatList,
    hasSavedAddresses,
    shouldHidePage: items.length === 0 && !isSubmittingOrder,
    addressMode,
    setAddressMode,
    selectedAddressId,
    isSubmittingOrder,
    isEditSheetOpen,
    setIsEditSheetOpen,
    manualForm,
    editForm,
    summary,
    handleSelectSavedAddress,
    handleOpenEditSheet,
    onEditSubmit,
    handleCheckout,
  };
}
