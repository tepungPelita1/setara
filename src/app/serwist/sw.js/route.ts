import { randomUUID } from "node:crypto";
import { cacheLife } from "next/cache";
import { createSerwistRoute } from "@serwist/turbopack";

/**
 * Bundles src/app/sw.ts with the list of build assets. `use cache` makes `next build` wait for
 * it and prerender the route, which it must: the Docker image has neither the source nor
 * esbuild. Only GET is exported because Cache Components rejects the route segment options
 * (`dynamic`, `revalidate`) that the package returns with it.
 */
async function buildServiceWorker(): Promise<string> {
  "use cache";
  cacheLife({ stale: Infinity, revalidate: Infinity, expire: Infinity });
  const bundle = createSerwistRoute({
    swSrc: "src/app/sw.ts",
    // Scripts, styles and the preloaded fonts. File names carry a hash, so they need no revision.
    globPatterns: [".next/static/chunks/**/*.{js,css}", ".next/static/media/*.p.*woff2"],
    additionalPrecacheEntries: [{ url: "/luar-talian", revision: randomUUID() }],
    useNativeEsbuild: true, // the default on Linux is esbuild-wasm, which is not installed
    esbuildOptions: { format: "iife", sourcemap: false },
  });
  const response = await bundle.GET(new Request("http://localhost"), { params: Promise.resolve({ path: "sw.js" }) });
  return response.text();
}

export async function GET() {
  return new Response(await buildServiceWorker(), {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      // Without this Cloudflare keeps .js files at the edge and phones would never see an update.
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
