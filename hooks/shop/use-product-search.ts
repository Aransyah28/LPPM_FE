"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useDebouncedCallback } from "use-debounce";

import { searchPublishedBooks } from "@/lib/shop/catalog";
import {
  filterSearchResultsByScope,
  type SearchMatchScope,
} from "@/lib/shop/search";
import type { BookSearchMeta, BookSearchResult } from "@/lib/types";

export function useProductSearchDialog(
  open: boolean,
  onOpenChange: (open: boolean) => void,
  inputRef: RefObject<HTMLInputElement | null>,
) {
  const router = useRouter();
  const abortRef = useRef<AbortController | null>(null);

  const [inputValue, setInputValue] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [scope, setScope] = useState<SearchMatchScope>("all");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [searchMeta, setSearchMeta] = useState<BookSearchMeta | undefined>(undefined);

  const executeSearch = async (raw: string) => {
    const trimmed = raw.trim();
    abortRef.current?.abort();

    if (!trimmed) {
      setActiveQuery("");
      setResults([]);
      setSearchMeta(undefined);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setActiveQuery(trimmed);
    setScope("all");
    setIsLoading(true);
    setErrorMessage(null);

    const res = await searchPublishedBooks(trimmed, 30, controller.signal);
    if (controller.signal.aborted) return;

    setIsLoading(false);
    if (!res.ok || !res.data) {
      setResults([]);
      setSearchMeta(undefined);
      setErrorMessage(res.message || "Gagal memuat hasil pencarian.");
      return;
    }

    setResults(res.data);
    setSearchMeta(res.searchMeta);
  };

  const debouncedSearch = useDebouncedCallback((value: string) => {
    void executeSearch(value);
  }, 300);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(timer);
    }
    debouncedSearch.cancel();
    abortRef.current?.abort();
  }, [open, debouncedSearch, inputRef]);

  useEffect(() => {
    return () => {
      debouncedSearch.cancel();
      abortRef.current?.abort();
    };
  }, [debouncedSearch]);

  const titleCount = useMemo(
    () => results.filter((item) => item.searchMatch.matchedIn.includes("judul")).length,
    [results],
  );
  const descCount = useMemo(
    () => results.filter((item) => item.searchMatch.matchedIn.includes("deskripsi")).length,
    [results],
  );
  const filteredResults = useMemo(
    () => filterSearchResultsByScope(results, scope),
    [results, scope],
  );

  const handleInputChange = (value: string) => {
    setInputValue(value);
    if (!value.trim()) {
      debouncedSearch.cancel();
      void executeSearch("");
      return;
    }
    setIsLoading(true);
    debouncedSearch(value);
  };

  const handleSuggestionClick = (keyword: string) => {
    debouncedSearch.cancel();
    setInputValue(keyword);
    void executeSearch(keyword);
    inputRef.current?.focus();
  };

  const handleClear = () => {
    debouncedSearch.cancel();
    setInputValue("");
    void executeSearch("");
    inputRef.current?.focus();
  };

  const handleRetry = () => {
    void executeSearch(inputValue);
  };

  const flushSearch = () => {
    debouncedSearch.flush();
  };

  const goToCatalogResults = () => {
    onOpenChange(false);
    const trimmed = inputValue.trim();
    router.push(trimmed ? `/catalog?q=${encodeURIComponent(trimmed)}` : "/catalog");
  };

  const hasQuery = activeQuery.length > 0 || inputValue.trim().length > 0;
  const totalCount = searchMeta?.total ?? results.length;

  return {
    inputValue,
    activeQuery,
    scope,
    setScope,
    isLoading,
    errorMessage,
    results,
    searchMeta,
    titleCount,
    descCount,
    filteredResults,
    hasQuery,
    totalCount,
    handleInputChange,
    handleSuggestionClick,
    handleClear,
    handleRetry,
    flushSearch,
    goToCatalogResults,
  };
}
