"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useDateRangeFilter } from "@/hooks/admin/use-date-range-filter";
import {
  ADMIN_SUBMISSIONS_PAGE_SIZE,
  filterAndSortAdminSubmissions,
  partitionSubmissionAssets,
  resolveSubmissionAuthors,
  type SubmissionSortField,
} from "@/lib/admin/submissions";
import { downloadRemoteFile } from "@/lib/file";
import type { SubmissionAsset } from "@/lib/types";
import {
  loadAdminPage,
  subscribeAdminSubmissionStream,
  useAdminStore,
} from "@/stores/admin-store";

export function useAdminSubmissionsList() {
  const submissions = useAdminStore((state) => state.submissions);

  useEffect(() => {
    const refreshController = new AbortController();
    const triggerRefresh = () => {
      void loadAdminPage(
        "/admin/submissions",
        refreshController.signal,
        true,
      ).catch(() => {});
    };

    const unsubscribe = subscribeAdminSubmissionStream((event) => {
      toast.success(`Pengajuan baru masuk: ${event.kode} — ${event.judulKarya}`);
      triggerRefresh();
    });

    const handleVisibleOrFocus = () => {
      if (document.visibilityState === "visible") {
        triggerRefresh();
      }
    };

    window.addEventListener("focus", handleVisibleOrFocus);
    document.addEventListener("visibilitychange", handleVisibleOrFocus);
    const interval = setInterval(handleVisibleOrFocus, 30_000);

    return () => {
      refreshController.abort();
      unsubscribe();
      window.removeEventListener("focus", handleVisibleOrFocus);
      document.removeEventListener("visibilitychange", handleVisibleOrFocus);
      clearInterval(interval);
    };
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [sortField, setSortField] = useState<SubmissionSortField>("tanggal");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(ADMIN_SUBMISSIONS_PAGE_SIZE);

  const dateFilter = useDateRangeFilter(() => setCurrentPage(1));

  const filteredSubmissions = useMemo(
    () =>
      filterAndSortAdminSubmissions(submissions, {
        searchQuery,
        startDate: dateFilter.startDate,
        endDate: dateFilter.endDate,
        sortField,
        sortDirection,
      }),
    [
      submissions,
      searchQuery,
      dateFilter.startDate,
      dateFilter.endDate,
      sortField,
      sortDirection,
    ],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSubmissions.length / pageSize),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSubmissions = filteredSubmissions.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  function handleSearchChange(val: string) {
    setSearchQuery(val);
    setCurrentPage(1);
  }

  function handleSort(key: string) {
    const field = key as SubmissionSortField;
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection(field === "tanggal" ? "desc" : "asc");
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
    setSortField("tanggal");
    setSortDirection("desc");
    setCurrentPage(1);
  }

  const hasActiveFilter = Boolean(
    searchQuery.trim() ||
      dateFilter.activeFilterCount > 0 ||
      sortField !== "tanggal" ||
      sortDirection !== "desc",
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
    totalFilteredCount: filteredSubmissions.length,
    paginatedSubmissions,
    hasActiveFilter,
    dateFilter,
    handleSearchChange,
    handleSort,
    handlePageSizeChange,
    handleResetFilter,
  };
}

export function useAdminSubmissionDetail(submissionCode: string) {
  const submission = useAdminStore((state) =>
    state.submissions.find(
      (item) => item.kode === submissionCode || item.id === submissionCode,
    ),
  );
  const [previewAsset, setPreviewAsset] = useState<SubmissionAsset | null>(null);

  const assets = partitionSubmissionAssets(submission?.aset);
  const authorList = submission ? resolveSubmissionAuthors(submission) : [];

  async function handleDownloadAsset(file: SubmissionAsset) {
    if (!file.url) return;
    await downloadRemoteFile(file.url, file.nama || "berkas");
  }

  return {
    submission,
    previewAssets: assets.previewAssets,
    attachmentAssets: assets.attachmentAssets,
    authorList,
    previewAsset,
    setPreviewAsset,
    handleDownloadAsset,
  };
}
