"use client";

import { useEffect, useState } from "react";

import type { ApiResponse } from "@/lib/api";

export function useCatalogRequest<Key, Data>(
  key: Key,
  load: (key: Key, signal: AbortSignal) => Promise<ApiResponse<Data>>,
  { refreshOnFocus = false }: { refreshOnFocus?: boolean } = {},
) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: Key; attempt: number; response: ApiResponse<Data> }>();

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;
    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await load(key, controller.signal);
        // Ignore any response from a route or retry that is no longer active.
        if (!controller.signal.aborted) setResult({ key, attempt, response });
      } finally {
        inFlight = false;
      }
    };
    const onFocus = () => {
      if (document.visibilityState === "visible") void refresh();
    };

    void refresh();
    if (refreshOnFocus) {
      window.addEventListener("focus", onFocus);
      document.addEventListener("visibilitychange", onFocus);
    }
    return () => {
      controller.abort();
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [attempt, key, load, refreshOnFocus]);

  const response = result?.key === key && result?.attempt === attempt ? result.response : undefined;
  return { response, retry: () => setAttempt((current) => current + 1) };
}
