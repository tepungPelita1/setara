"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** Shown on every screen while the device is offline. The offline page says the same, so it hides this. */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (online) return null;
  return (
    <div className="sticky top-0 z-50 bg-background px-4 pt-[max(8px,env(safe-area-inset-top))] pb-2 [body:has([data-offline-page])_&]:hidden">
      <Alert className="mx-auto max-w-[1080px]">
        <WifiOff />
        <AlertTitle>Tiada sambungan internet</AlertTitle>
        <AlertDescription>Paparan mungkin bukan yang terkini. Bayaran hanya boleh dihantar apabila ada sambungan.</AlertDescription>
      </Alert>
    </div>
  );
}
