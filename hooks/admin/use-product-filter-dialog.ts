"use client";

import { useEffect, useState, type RefObject } from "react";

import {
  normalizePriceFilterRange,
  parsePriceFilterInput,
} from "@/lib/admin/products";
import type { Category } from "@/lib/types";

interface UseProductFilterDialogOptions {
  dropdownRef: RefObject<HTMLDivElement | null>;
  categories: Category[];
  maxPriceCeiling: number;
  appliedCategories: string[];
  appliedMinPrice: number | null;
  appliedMaxPrice: number | null;
  onOpenChange: (open: boolean) => void;
  onApply: (filters: {
    categories: string[];
    minPrice: number | null;
    maxPrice: number | null;
  }) => void;
  onReset: () => void;
}

export function useProductFilterDialog({
  dropdownRef,
  categories,
  maxPriceCeiling,
  appliedCategories,
  appliedMinPrice,
  appliedMaxPrice,
  onOpenChange,
  onApply,
  onReset,
}: UseProductFilterDialogOptions) {
  const safeCeiling = Math.max(50000, maxPriceCeiling);
  const [draftCategories, setDraftCategories] = useState<string[] | null>(null);
  const [draftMinPrice, setDraftMinPrice] = useState<string | null>(null);
  const [draftMaxPrice, setDraftMaxPrice] = useState<string | null>(null);
  const [categorySearchQuery, setCategorySearchQuery] = useState("");
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);

  const selectedCategories = draftCategories ?? appliedCategories;
  const minPrice = draftMinPrice ?? String(appliedMinPrice ?? 0);
  const maxPrice = draftMaxPrice ?? String(appliedMaxPrice ?? safeCeiling);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setDraftCategories(null);
      setDraftMinPrice(null);
      setDraftMaxPrice(null);
      setCategorySearchQuery("");
      setIsCategoryDropdownOpen(false);
    }
    onOpenChange(nextOpen);
  }

  useEffect(() => {
    if (!isCategoryDropdownOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsCategoryDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isCategoryDropdownOpen, dropdownRef]);

  const { minPrice: parsedMin, maxPrice: parsedMax } = normalizePriceFilterRange(
    minPrice,
    maxPrice,
    safeCeiling,
  );

  const matchingCategories = categories.filter((cat) =>
    cat.nama.toLowerCase().includes(categorySearchQuery.trim().toLowerCase()),
  );

  function handleNormalizeInputs() {
    const normalized = normalizePriceFilterRange(minPrice, maxPrice, safeCeiling);
    setDraftMinPrice(String(normalized.minPrice));
    setDraftMaxPrice(String(normalized.maxPrice));
  }

  function toggleCategory(categoryName: string, isCurrentlyChecked: boolean) {
    const next = isCurrentlyChecked
      ? selectedCategories.filter((c) => c !== categoryName)
      : [...selectedCategories, categoryName];
    setDraftCategories(next);
  }

  function handleRangeMinChange(rawValue: string) {
    const val = Math.min(Number(rawValue), Math.max(0, parsedMax - 5000));
    setDraftMinPrice(String(Math.max(0, val)));
  }

  function handleRangeMaxChange(rawValue: string) {
    const val = Math.max(
      Number(rawValue),
      Math.min(safeCeiling, parsedMin + 5000),
    );
    setDraftMaxPrice(String(Math.min(safeCeiling, val)));
  }

  function handleReset() {
    onReset();
    handleOpenChange(false);
  }

  function handleApply() {
    const finalMin = parsePriceFilterInput(minPrice, 0, safeCeiling);
    const finalMax = Math.max(
      finalMin,
      parsePriceFilterInput(maxPrice, safeCeiling, safeCeiling),
    );
    onApply({
      categories: selectedCategories,
      minPrice: finalMin > 0 ? finalMin : null,
      maxPrice: finalMax < safeCeiling ? finalMax : null,
    });
    handleOpenChange(false);
  }

  return {
    safeCeiling,
    selectedCategories,
    clearSelectedCategories: () => setDraftCategories([]),
    minPrice,
    setDraftMinPrice,
    maxPrice,
    setDraftMaxPrice,
    parsedMin,
    parsedMax,
    categorySearchQuery,
    setCategorySearchQuery,
    isCategoryDropdownOpen,
    setIsCategoryDropdownOpen,
    matchingCategories,
    handleOpenChange,
    handleNormalizeInputs,
    toggleCategory,
    handleRangeMinChange,
    handleRangeMaxChange,
    handleReset,
    handleApply,
  };
}
