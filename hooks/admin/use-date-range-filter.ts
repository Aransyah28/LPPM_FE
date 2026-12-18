"use client";

import { useState } from "react";

export function useDateRangeFilter(onAfterChange?: () => void) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [draftStartDate, setDraftStartDate] = useState("");
  const [draftEndDate, setDraftEndDate] = useState("");

  const activeFilterCount = (startDate ? 1 : 0) + (endDate ? 1 : 0);

  function openFilterModal() {
    setDraftStartDate(startDate);
    setDraftEndDate(endDate);
    setIsFilterModalOpen(true);
  }

  function applyFilterModal() {
    setStartDate(draftStartDate);
    setEndDate(draftEndDate);
    onAfterChange?.();
    setIsFilterModalOpen(false);
  }

  function resetDateRange() {
    setStartDate("");
    setEndDate("");
  }

  return {
    startDate,
    endDate,
    activeFilterCount,
    isFilterModalOpen,
    setIsFilterModalOpen,
    draftStartDate,
    setDraftStartDate,
    draftEndDate,
    setDraftEndDate,
    openFilterModal,
    applyFilterModal,
    resetDateRange,
  };
}
