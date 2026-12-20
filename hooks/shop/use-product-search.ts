"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useDebouncedCallback } from "use-debounce";

import { useSessionRecommendations } from "@/hooks/shop/use-session-recommendations";
import { searchPublishedBooks } from "@/lib/shop/catalog";
import { trackSearchSignal } from "@/lib/shop/recommendations";
import {
  filterSearchResultsByScope,
  type SearchMatchScope,
} from "@/lib/shop/search";
import type { BookSearchMeta, BookSearchResult } from "@/lib/types";

// Only queries that stay unchanged this long are recorded, so intermediate
// keystrokes from the live search never pollute the session profile.
const SEARCH_SIGNAL_DELAY_MS = 1200;

export function useProductSearchDialog(
  open: boolean,
  onOpenChange: (open: boolean) => void,
  inputRef: RefObject<HTMLInputElement | null>,
) {
  const router = useRouter();
  const abortRef = useRef<AbortController | null>(null);
  const searchSignalTimer = useRef<number | null>(null);

  const [inputValue, setInputValue] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [scope, setScope] = useState<SearchMatchScope>("all");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [searchMeta, setSearchMeta] = useState<BookSearchMeta | undefined>(undefined);

  const hasQuery = activeQuery.length > 0 || inputValue.trim().length > 0;
  const forYou = useSessionRecommendations({ limit: 6, enabled: open && !hasQuery });

  const cancelSearchTracking = () => {
    if (searchSignalTimer.current !== null) {
      window.clearTimeout(searchSignalTimer.current);
      searchSignalTimer.current = null;
    }
  };

  const executeSearch = async (raw: string) => {
    const trimmed = raw.trim();
    abortRef.current?.abort();
    cancelSearchTracking();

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

    // Record the query once the user pauses on it.
    searchSignalTimer.current = window.setTimeout(() => {
      searchSignalTimer.current = null;
      trackSearchSignal(trimmed);
    }, SEARCH_SIGNAL_DELAY_MS);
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
    cancelSearchTracking();
  }, [open, debouncedSearch, inputRef]);

  useEffect(() => {
    return () => {
      debouncedSearch.cancel();
      abortRef.current?.abort();
      if (searchSignalTimer.current !== null) window.clearTimeout(searchSignalTimer.current);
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
    forYou,
    handleInputChange,
    handleSuggestionClick,
    handleClear,
    handleRetry,
    flushSearch,
    goToCatalogResults,
  };
}
