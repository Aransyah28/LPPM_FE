"use client";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000/api/v1";

export const AUTH_TOKEN_KEY = "lppm-auth-token";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  message?: string;
  status?: number;
  meta?: { totalPages: number };
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  token: string | null = getAuthToken()
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      credentials: "include",
    });

    const contentType = response.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const payload = isJson ? await response.json() : null;

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          payload?.message ||
          payload?.error ||
          `Permintaan gagal dengan status ${response.status}`,
      };
    }

    return {
      ok: true,
      status: response.status,
      data: payload?.data !== undefined ? payload.data : payload,
      message: payload?.message,
      meta: payload?.meta,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      message:
        err instanceof Error
          ? `Tidak dapat terhubung ke server (${err.message})`
          : "Tidak dapat terhubung ke server backend.",
    };
  }
}
