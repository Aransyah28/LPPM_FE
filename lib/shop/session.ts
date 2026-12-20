const STORAGE_KEY = "lppm.rec_session";
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;

function createSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** Existing anonymous recommendation session id, if one was stored and is valid. */
export function getRecSessionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && SESSION_ID_PATTERN.test(stored)) return stored;
    if (stored) window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable (private mode, blocked cookies).
  }
  return null;
}

/**
 * Returns the browser's recommendation session id, creating one on first use.
 * The id is an anonymous random value shared by every page in the store.
 */
export function getOrCreateRecSessionId(): string | null {
  const existing = getRecSessionId();
  if (existing) return existing;
  if (typeof window === "undefined") return null;

  const created = createSessionId();
  try {
    window.localStorage.setItem(STORAGE_KEY, created);
  } catch {
    return null;
  }
  return created;
}

export { STORAGE_KEY as REC_SESSION_STORAGE_KEY };
