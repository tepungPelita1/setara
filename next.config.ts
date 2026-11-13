import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-host Docker via Dokploy: output a standalone build with traced files.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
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

export default nextConfig;
