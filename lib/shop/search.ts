import type { BookSearchResult } from "@/lib/types";

export type SearchMatchScope = "all" | "judul" | "deskripsi";

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

export const SUGGESTED_SEARCH_KEYWORDS = [
  "Kecerdasan Buatan",
  "Keamanan Siber",
  "UMKM & Bisnis",
  "Kesehatan Masyarakat",
  "Energi Terbarukan",
  "Psikologi Positif",
] as const;

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function normalizeHighlightTerms(rawQuery: string, matchedTerms: string[]): string[] {
  const queryWords = rawQuery
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter((word) => word.length >= 2);
  const candidates = [
    ...(rawQuery.trim().length >= 2 ? [rawQuery.trim()] : []),
    ...matchedTerms,
    ...queryWords,
  ];
  const unique = [
    ...new Set(candidates.map((term) => term.trim()).filter((term) => term.length >= 2)),
  ];
  return unique.sort((a, b) => b.length - a.length);
}

export function splitHighlightSegments(text: string, terms: string[]): HighlightSegment[] {
  if (!text || terms.length === 0) return [{ text, highlighted: false }];

  const partsPattern = terms
    .map((term) => {
      const escaped = escapeRegExp(term);
      return term.length <= 4 && !term.includes(" ") ? `\\b${escaped}\\b` : escaped;
    })
    .join("|");
  const pattern = new RegExp(`(${partsPattern})`, "gi");
  return text
    .split(pattern)
    .filter(Boolean)
    .map((part, index) => ({
      text: part,
      highlighted: index % 2 === 1,
    }));
}

export function buildSynopsisSnippet(
  description: string | undefined,
  terms: string[],
  maxLength = 165,
): string {
  const clean = description?.replace(/\s+/g, " ").trim() ?? "";
  if (!clean) return "";
  if (clean.length <= maxLength || terms.length === 0) {
    return clean.length > maxLength ? `${clean.slice(0, maxLength - 1).trimEnd()}…` : clean;
  }

  let firstMatchIndex = -1;
  for (const term of terms) {
    const escaped = escapeRegExp(term);
    const re =
      term.length <= 4 && !term.includes(" ")
        ? new RegExp(`\\b${escaped}\\b`, "i")
        : new RegExp(escaped, "i");
    const match = re.exec(clean);
    if (match && (firstMatchIndex === -1 || match.index < firstMatchIndex)) {
      firstMatchIndex = match.index;
    }
  }

  if (firstMatchIndex === -1) {
    return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
  }

  let start = Math.max(0, firstMatchIndex - 48);
  if (start > 0) {
    const nextSpace = clean.indexOf(" ", start);
    if (nextSpace !== -1 && nextSpace < firstMatchIndex) start = nextSpace + 1;
  }

  let end = Math.min(clean.length, start + maxLength);
  if (end < clean.length) {
    const prevSpace = clean.lastIndexOf(" ", end);
    if (prevSpace > start + 40) end = prevSpace;
  }

  const slice = clean.slice(start, end).trim();
  return `${start > 0 ? "…" : ""}${slice}${end < clean.length ? "…" : ""}`;
}

export function formatSearchMatchLocation(
  matchedIn: Array<"judul" | "deskripsi">,
  isSemanticOnly: boolean,
): string {
  const hasTitle = matchedIn.includes("judul");
  const hasDesc = matchedIn.includes("deskripsi");
  if (isSemanticOnly) {
    if (hasTitle && hasDesc) return "Topik terkait · Judul & Sinopsis";
    if (hasTitle) return "Topik terkait · Judul";
    return "Topik terkait · Sinopsis";
  }
  if (hasTitle && hasDesc) return "Judul & Sinopsis";
  if (hasTitle) return "Judul";
  if (hasDesc) return "Sinopsis";
  return "Relevan";
}

export function filterSearchResultsByScope(
  results: BookSearchResult[],
  scope: SearchMatchScope,
): BookSearchResult[] {
  if (scope === "all") return results;
  return results.filter((item) => item.searchMatch.matchedIn.includes(scope));
}
