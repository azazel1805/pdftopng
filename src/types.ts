export interface PageImage {
  page: number;
  width: number;
  height: number;
  bytes: number;
  url: string;
  blob: Blob;
}

export interface ToastItem {
  id: number;
  kind: "success" | "error" | "info";
  msg: string;
}

export type Status = "idle" | "rendering" | "ready" | "error";

export const SCALES = [
  { v: 1, dpi: 72 },
  { v: 1.5, dpi: 108 },
  { v: 2, dpi: 144 },
  { v: 3, dpi: 216 },
] as const;

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function padNum(n: number): string {
  return String(n).padStart(3, "0");
}

export function sanitizePrefix(s: string): string {
  return s
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

export function defaultPrefixFromName(fileName: string): string {
  const base = fileName.replace(/\.pdf$/i, "").trim();
  return sanitizePrefix(base) || "sayfalar";
}
