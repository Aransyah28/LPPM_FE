"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import {
  fetchHomeRecommendations,
  getSessionVersion,
  subscribeSessionChanges,
} from "@/lib/shop/recommendations";
import { getOrCreateRecSessionId } from "@/lib/shop/session";
import type { RecommendedBook } from "@/lib/types";

/** Anonymous browser session id, resolved on the client after hydration. */
export function useRecSessionId(): string | null {
  const [sessionId] = useState<string | null>(() =>
    typeof window === "undefined" ? null : getOrCreateRecSessionId(),
  );
  return sessionId;
}

/** Bumps whenever any tracked interaction changes the session profile. */
export function useSessionVersion(): number {
  return useSyncExternalStore(subscribeSessionChanges, getSessionVersion, () => 0);
}

type SessionRecommendationState = {
  status: "idle" | "loading" | "ready" | "error";
  results: RecommendedBook[];
  events: number;
  errorMessage?: string;
};

export function useSessionRecommendations({
  limit = 8,
  enabled = true,
  debounceMs = 350,
}: {
  limit?: number;
  enabled?: boolean;
  debounceMs?: number;
} = {}) {
  const sessionId = useRecSessionId();
  const version = useSessionVersion();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<SessionRecommendationState>({
    status: "idle",
    results: [],
    events: 0,
  });

  useEffect(() => {
    if (!enabled || !sessionId) return;

    const controller = new AbortController();
    let active = true;
    const delay = attempt === 0 && version === 0 ? 0 : debounceMs;
    const timer = window.setTimeout(async () => {
      setState((current) => ({ ...current, status: "loading", errorMessage: undefined }));
      const response = await fetchHomeRecommendations(sessionId, limit, controller.signal);
      if (!active || controller.signal.aborted) return;

      if (!response.ok || !response.data) {
        setState((current) => ({
          ...current,
          status: "error",
          errorMessage: response.message || "Rekomendasi belum bisa dimuat.",
        }));
        return;
      }

      setState({
        status: "ready",
        results: response.data.results,
        events: response.data.events,
      });
    }, delay);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [sessionId, version, limit, enabled, debounceMs, attempt]);

  const retry = () => setAttempt((current) => current + 1);

  return {
    status: state.status,
    results: state.results,
    events: state.events,
    errorMessage: state.errorMessage,
    isLoading: state.status === "idle" || state.status === "loading",
    personalized: state.events > 0,
    sessionId,
    retry,
  };
}
