// Service worker, bundled into /serwist/sw.js at build time.
//
// It stores two things only: hashed build assets and the offline page. Pages, RSC payloads,
// receipts, statements, QR images and /api responses are personal or change often, so none of
// them is ever written to a cache. A request that matches no route below goes straight to the network.
import { NetworkOnly, Serwist, type PrecacheEntry } from "serwist";

declare const self: { __SW_MANIFEST: PrecacheEntry[] | undefined };

const OFFLINE_PAGE = "/luar-talian";

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  // Take over at once. Pages always come from the network, so the next one is the new version.
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [{ matcher: ({ request }) => request.mode === "navigate", handler: new NetworkOnly() }],
  fallbacks: { entries: [{ url: OFFLINE_PAGE, matcher: () => true }] },
});

// A form or shared receipt sent with no connection: show the offline page instead of the
// browser's error. Online POSTs are left to the browser, and nothing is queued (PRD 16).
serwist.registerCapture(
  ({ request }) => request.mode === "navigate" && !navigator.onLine,
  async () => (await serwist.matchPrecache(OFFLINE_PAGE)) ?? Response.error(),
  "POST",
);

serwist.addEventListeners();
