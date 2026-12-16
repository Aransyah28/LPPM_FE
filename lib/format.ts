import type { PaymentMethod } from "@/lib/types";

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  })
    .format(value)
    .replace(/^(-?)Rp\s+/, "$1Rp");
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function paymentMethodLabel(method: PaymentMethod): string {
  if (method === "BCA_VA") return "BCA Virtual Account";
  if (method === "BNI_VA") return "BNI Virtual Account";
  return "BRI Virtual Account";
}

export function getInitialName(nama: string): string {
  return nama
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Formats multiple authors cleanly for list display while safely falling back to primary author.
 */
export function formatAuthors(daftarPenulis?: string[], fallback?: string): string {
  const unique = Array.from(
    new Set(
      (daftarPenulis ?? [])
        .map((author) => author.trim())
        .filter(Boolean)
    )
  );
  if (unique.length > 0) return unique.join(", ");
  return fallback?.trim() || "—";
}

/**
 * Rounds numeric dimensions (e.g. Postgres float4/real) to 2 decimal places for form & display use.
 */
export function formatDimensionValue(value?: number | null): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "";
  return String(Math.round(value * 100) / 100);
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  januari: 0,
  feb: 1,
  februari: 1,
  mar: 2,
  maret: 2,
  apr: 3,
  april: 3,
  mei: 4,
  may: 4,
  jun: 5,
  juni: 5,
  jul: 6,
  juli: 6,
  agu: 7,
  agust: 7,
  agustus: 7,
  aug: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  oct: 9,
  nov: 10,
  november: 10,
  des: 11,
  desember: 11,
  dec: 11,
};

/**
 * Parses either an ISO timestamp or an Indonesian formatted display date (e.g. "28 Mei 2025")
 * into epoch milliseconds for reliable sorting and date-range filtering.
 */
export function parseFlexibleDate(primaryIso?: string, displayFallback?: string): number {
  if (primaryIso) {
    const isoTs = new Date(primaryIso).getTime();
    if (!Number.isNaN(isoTs)) return isoTs;
  }

  if (!displayFallback) return 0;

  const cleaned = displayFallback.replace(/,/g, "").trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 3) {
    const day = parseInt(parts[0], 10);
    const month = MONTH_INDEX[parts[1].toLowerCase()];
    const year = parseInt(parts[2], 10);
    if (!Number.isNaN(day) && month !== undefined && !Number.isNaN(year)) {
      return new Date(year, month, day).getTime();
    }
  }

  const fallbackTs = new Date(displayFallback).getTime();
  return Number.isNaN(fallbackTs) ? 0 : fallbackTs;
}

/**
 * Checks whether a timestamp falls within local YYYY-MM-DD start/end date bounds.
 */
export function isWithinLocalDateRange(
  timestamp: number,
  startDate: string,
  endDate: string
): boolean {
  if (!startDate && !endDate) return true;
  if (!timestamp) return false;

  if (startDate) {
    const startTs = new Date(`${startDate}T00:00:00`).getTime();
    if (!Number.isNaN(startTs) && timestamp < startTs) return false;
  }

  if (endDate) {
    const endTs = new Date(`${endDate}T23:59:59.999`).getTime();
    if (!Number.isNaN(endTs) && timestamp > endTs) return false;
  }

  return true;
}
