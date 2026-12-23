"use client";

import { useEffect } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

const CHECK_MS = 5_000;

/**
 * Opens the page the user asked for: the service worker shows the offline page under that
 * page's own address. `replace` and not `reload`, which would send a form post again.
 */
function openWantedPage() {
  const { pathname, search } = window.location;
  window.location.replace(pathname === "/luar-talian" ? "/" : pathname + search);
}

/** Phones often report "online" while the signal is too weak, so ask the server as well. */
async function openWhenReachable() {
  if (!navigator.onLine) return;
  const response = await fetch("/manifest.webmanifest", { method: "HEAD", cache: "no-store" }).catch(() => null);
  if (response?.ok) openWantedPage();
}

export function OfflineRetry() {
  useEffect(() => {
    const timer = setInterval(openWhenReachable, CHECK_MS);
    window.addEventListener("online", openWantedPage);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", openWantedPage);
    };
  }, []);
  return <Button size="lg" onClick={openWantedPage}><RotateCw data-icon="inline-start" />Cuba lagi</Button>;
}
