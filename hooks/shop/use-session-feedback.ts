"use client";

import { useEffect, useState } from "react";

import { useRecSessionId, useSessionVersion } from "@/hooks/shop/use-session-recommendations";
import {
  fetchRecommendationSession,
  notifySessionChanged,
  recordSessionEvent,
  removeSessionBookEvents,
} from "@/lib/shop/recommendations";
import type { SessionEvent } from "@/lib/types";

/**
 * Like / "not interested" state for one book, backed by the session event log.
 * Saving and dismissing are mutually exclusive; clicking the active control
 * removes that signal again.
 */
export function useBookFeedback(bookId: string | undefined) {
  const sessionId = useRecSessionId();
  const version = useSessionVersion();
  const [snapshot, setSnapshot] = useState<{ key: string; events: SessionEvent[] }>({
    key: "",
    events: [],
  });
  const [pending, setPending] = useState<"like" | "dislike" | null>(null);
  const activeKey = sessionId && bookId ? `${sessionId}:${bookId}` : "";

  useEffect(() => {
    if (!sessionId || !bookId) return;
    const key = `${sessionId}:${bookId}`;
    const controller = new AbortController();
    void fetchRecommendationSession(sessionId, controller.signal).then((response) => {
      if (controller.signal.aborted || !response.ok || !response.data) return;
      setSnapshot({ key, events: response.data.events });
    });
    return () => controller.abort();
  }, [sessionId, bookId, version]);

  // Ignore a snapshot fetched for a previously opened book or session.
  const events = snapshot.key === activeKey ? snapshot.events : [];
  const liked = Boolean(bookId && events.some((event) => event.bookId === bookId && event.type === "like"));
  const disliked = Boolean(
    bookId && events.some((event) => event.bookId === bookId && event.type === "dislike"),
  );

  async function toggle(type: "like" | "dislike") {
    if (!sessionId || !bookId || pending) return;
    setPending(type);
    const isActive = type === "like" ? liked : disliked;
    const response = isActive
      ? await removeSessionBookEvents(sessionId, bookId, type)
      : await recordSessionEvent(sessionId, { type, bookId });
    if (response.ok) notifySessionChanged();
    setPending(null);
  }

  return {
    liked,
    disliked,
    pending,
    sessionReady: Boolean(sessionId),
    toggleLike: () => void toggle("like"),
    toggleDislike: () => void toggle("dislike"),
  };
}
