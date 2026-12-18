"use client";

import { useRef, useState } from "react";

import type { BookCollections } from "@/lib/shop/catalog";

export const BOOK_COLLECTION_TABS = [
  {
    key: "bestsellers",
    label: "Terlaris",
    empty: "Belum ada buku terlaris",
    description: "Daftar ini akan muncul setelah ada penjualan buku.",
  },
  {
    key: "promotions",
    label: "Promo",
    empty: "Belum ada promo aktif",
    description: "Buku dengan diskon yang sedang berlaku akan muncul di sini.",
  },
  {
    key: "latest",
    label: "Terbaru",
    empty: "Belum ada terbitan baru",
    description: "Buku yang baru dipublikasikan akan muncul di sini.",
  },
] as const;

export function useBookCollections(collections: BookCollections) {
  const [activeTab, setActiveTab] = useState<keyof BookCollections>("latest");
  const latestTabRef = useRef<HTMLElement>(null);

  const hasLatest = collections.latest.length > 0;
  const hasPromotions = collections.promotions.length > 0;
  const hasBestsellers = collections.bestsellers.length > 0;
  const isAllEmpty = !hasLatest && !hasPromotions && !hasBestsellers;

  const handleTabChange = (value: unknown) => {
    const tab = BOOK_COLLECTION_TABS.find(({ key }) => key === value);
    if (tab) setActiveTab(tab.key);
  };

  const focusLatestTab = () => {
    setActiveTab("latest");
    // Move focus before the action's inactive panel is removed.
    latestTabRef.current?.focus();
  };

  const openPromotionsTab = () => setActiveTab("promotions");

  return {
    activeTab,
    latestTabRef,
    hasLatest,
    hasPromotions,
    hasBestsellers,
    isAllEmpty,
    handleTabChange,
    focusLatestTab,
    openPromotionsTab,
  };
}
