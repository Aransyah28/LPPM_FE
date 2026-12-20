"use client";

import { apiRequest, type ApiResponse } from "@/lib/api";
import { getOrCreateRecSessionId } from "@/lib/shop/session";
import type {
  RecommendationEventType,
  RecommendationSession,
  RecommendedBook,
  SessionRecommendationPayload,
} from "@/lib/types";
import { useCatalogStore } from "@/stores/catalog-store";

/* -------------------------------------------------------------------------- */
/* Change bus                                                                 */
/* -------------------------------------------------------------------------- */
// Every recorded signal bumps a version so mounted recommendation surfaces
// (home "Untukmu", search dialog, product feedback buttons) refresh together.

let sessionVersion = 0;
const listeners = new Set<() => void>();

export function subscribeSessionChanges(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSessionVersion(): number {
  return sessionVersion;
}

export function notifySessionChanged(): void {
  sessionVersion += 1;
  for (const listener of [...listeners]) listener();
}

/* -------------------------------------------------------------------------- */
/* Requests                                                                   */
/* -------------------------------------------------------------------------- */

function cacheRecommended(books: RecommendedBook[]): void {
  if (books.length > 0) useCatalogStore.getState().cacheBooks(books, false);
}

export async function fetchSimilarBooks(
  bookId: string,
  limit: number,
  signal: AbortSignal,
): Promise<ApiResponse<RecommendedBook[]>> {
  const response = await apiRequest<RecommendedBook[]>(
    `/books/${encodeURIComponent(bookId)}/similar?limit=${limit}`,
    { signal, cache: "no-store" },
    null,
  );
  if (response.ok && response.data && !signal.aborted) cacheRecommended(response.data);
  return response;
}

export async function fetchHomeRecommendations(
  sessionId: string | null,
  limit: number,
  signal: AbortSignal,
): Promise<ApiResponse<SessionRecommendationPayload>> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (sessionId) params.set("sessionId", sessionId);
  const response = await apiRequest<SessionRecommendationPayload>(
    `/recommendations/home?${params.toString()}`,
    { signal, cache: "no-store" },
    null,
  );
  if (response.ok && response.data && !signal.aborted) cacheRecommended(response.data.results);
  return response;
}

export async function fetchSessionRecommendations(
  sessionId: string,
  options: { limit: number; genre?: string },
  signal?: AbortSignal,
): Promise<ApiResponse<SessionRecommendationPayload>> {
  const response = await apiRequest<SessionRecommendationPayload>(
    `/recommendations/session/${encodeURIComponent(sessionId)}/recommend`,
    {
      method: "POST",
      body: JSON.stringify({ limit: options.limit, ...(options.genre ? { genre: options.genre } : {}) }),
      signal,
      cache: "no-store",
    },
    null,
  );
  if (response.ok && response.data && !signal?.aborted) cacheRecommended(response.data.results);
  return response;
}

export function fetchRecommendationSession(
  sessionId: string,
  signal?: AbortSignal,
): Promise<ApiResponse<RecommendationSession>> {
  return apiRequest<RecommendationSession>(
    `/recommendations/session/${encodeURIComponent(sessionId)}`,
    { signal, cache: "no-store" },
    null,
  );
}

export function recordSessionEvent(
  sessionId: string,
  payload: { type: RecommendationEventType; bookId?: string; query?: string },
): Promise<ApiResponse<RecommendationSession>> {
  return apiRequest<RecommendationSession>(
    `/recommendations/session/${encodeURIComponent(sessionId)}/events`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      // Let the event finish even if the user immediately navigates away.
      keepalive: true,
    },
    null,
  );
}

export function removeSessionBookEvents(
  sessionId: string,
  bookId: string,
  type?: RecommendationEventType,
): Promise<ApiResponse<RecommendationSession>> {
  const params = new URLSearchParams({ book_id: bookId });
  if (type) params.set("type", type);
  return apiRequest<RecommendationSession>(
    `/recommendations/session/${encodeURIComponent(sessionId)}/events?${params.toString()}`,
    { method: "DELETE" },
    null,
  );
}

export function clearRecommendationSession(
  sessionId: string,
): Promise<ApiResponse<RecommendationSession>> {
  return apiRequest<RecommendationSession>(
    `/recommendations/session/${encodeURIComponent(sessionId)}`,
    { method: "DELETE" },
    null,
  );
}

/* -------------------------------------------------------------------------- */
/* Fire-and-forget signal tracking                                            */
/* -------------------------------------------------------------------------- */

function fireAndForget(promise: Promise<ApiResponse<unknown>>): void {
  void promise
    .then((response) => {
      if (response.ok) notifySessionChanged();
    })
    .catch(() => undefined);
}

/** Records a settled search query for the session profile. */
export function trackSearchSignal(query: string): void {
  const trimmed = query.trim();
  if (!trimmed) return;
  const sessionId = getOrCreateRecSessionId();
  if (!sessionId) return;
  fireAndForget(recordSessionEvent(sessionId, { type: "search", query: trimmed }));
}

/** Records a book interaction (view, cart, like, dislike) for the session profile. */
export function trackBookSignal(
  type: Exclude<RecommendationEventType, "search">,
  bookId: string,
): void {
  if (!bookId) return;
  const sessionId = getOrCreateRecSessionId();
  if (!sessionId) return;
  fireAndForget(recordSessionEvent(sessionId, { type, bookId }));
}
