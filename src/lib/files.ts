// Upload rules. Checked in the browser for fast feedback and again on the server.
import type { Bucket } from "@/lib/data/types";

const MB = 1024 * 1024;
const IMAGES = ["image/jpeg", "image/png", "image/webp"] as const;

export const FILE_RULES: Record<Bucket, { types: readonly string[]; maxBytes: number; accept: string }> = {
  receipts: { types: [...IMAGES, "application/pdf"], maxBytes: 5 * MB, accept: "image/jpeg,image/png,image/webp,application/pdf" },
  "bill-statements": { types: [...IMAGES, "application/pdf"], maxBytes: 10 * MB, accept: "image/jpeg,image/png,image/webp,application/pdf" },
  "house-assets": { types: IMAGES, maxBytes: 2 * MB, accept: "image/jpeg,image/png,image/webp" },
};

export const FILE_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/** Type from the leading bytes. The browser-reported MIME type is not trusted. */
export function sniffType(b: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(0, 5) === "%PDF-") return "application/pdf";
  return null;
}

/** 1536000 -> "1.5 MB" */
export function formatBytes(bytes: number): string {
  return bytes >= MB ? `${(bytes / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
