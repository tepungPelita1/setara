import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { OfflineRetry } from "@/components/pwa/offline-retry";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export const metadata: Metadata = { title: "Tiada sambungan" };

/** Stored on the device by the service worker, so it must stay static and free of personal data. */
export default function OfflinePage() {
  return (
    <main data-offline-page className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-10">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon" aria-hidden="true"><WifiOff /></EmptyMedia>
          <EmptyTitle><h1>Tiada sambungan internet</h1></EmptyTitle>
          <EmptyDescription>Setara perlukan internet untuk memaparkan bil dan menghantar bayaran. Halaman ini akan dibuka semula apabila sambungan kembali.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><OfflineRetry /></EmptyContent>
      </Empty>
    </main>
  );
}
