import type { MetadataRoute } from "next";
import { FILE_RULES } from "@/lib/files";

/** Colours are `background` from DESIGN.md: the manifest cannot read CSS variables. */
const CANVAS = "#f7f6f3";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Setara",
    short_name: "Setara",
    description: "Pengurusan bil sewa & utiliti rumah kongsi",
    lang: "ms",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: CANVAS,
    theme_color: CANVAS,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Android only (PRD 9.2). Handled by src/app/(share)/kongsi/route.ts.
    share_target: {
      action: "/kongsi",
      method: "POST",
      enctype: "multipart/form-data",
      params: { files: [{ name: "resit", accept: [...FILE_RULES.receipts.types] }] },
    },
  };
}
