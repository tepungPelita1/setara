import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

const nextConfig: NextConfig = {
  // Self-host Docker via Dokploy: output a standalone build with traced files.
  output: "standalone",
  cacheComponents: true,
  // The dev badge sits over the avatar / header controls on a phone. Errors still surface.
  devIndicators: false,
  // Lets a phone on the home Wi-Fi load dev assets from `npm run dev -- -H 0.0.0.0`.
  allowedDevOrigins: ["192.168.*.*"],
  partialPrefetching: true,
  experimental: {
    // Receipts and bill statements (up to 10 MB) are uploaded through Server Actions.
    serverActions: { bodySizeLimit: "12mb" },
  },
  turbopack: {
    // Pin the project root so Turbopack doesn't walk up to the home dir
    // (there's a stray package-lock.json in C:\Users\aizam).
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Keeps esbuild, which bundles the service worker during the build, out of the server bundle.
export default withSerwist(nextConfig);
