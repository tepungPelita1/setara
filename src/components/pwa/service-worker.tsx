"use client";

import { useEffect } from "react";

/** Registers the service worker in production builds. */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // A worker left by a production build on the same port would serve its old files.
      navigator.serviceWorker.getRegistrations().then((all) => all.forEach((r) => r.unregister())).catch(console.error);
      return;
    }
    navigator.serviceWorker.register("/serwist/sw.js", { scope: "/", updateViaCache: "none" }).catch(console.error);
  }, []);
  return null;
}
