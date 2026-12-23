"use client";

import { useSyncExternalStore } from "react";
import { Download, EllipsisVertical, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { installState, promptInstall, subscribeInstall, type InstallState } from "./install-store";

/** Help for adding the app to the home screen. Gone once it runs as an installed app. */
export function InstallCard() {
  const state = useSyncExternalStore<InstallState | null>(subscribeInstall, installState, () => null);
  if (state === null || state === "installed") return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pasang Setara</CardTitle>
        <CardDescription>Letak Setara di skrin utama telefon supaya boleh dibuka terus seperti aplikasi lain.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {state === "prompt" && (
          <Button variant="outline" className="self-start" onClick={() => void promptInstall()}>
            <Download data-icon="inline-start" />
            Pasang sekarang
          </Button>
        )}
        {(state === "android" || state === "other") && (
          <Step icon={<EllipsisVertical />} device="Android (Chrome)">
            Buka menu di penjuru atas, kemudian pilih “Tambah ke skrin utama” (Add to Home screen) atau “Install app”.
          </Step>
        )}
        {(state === "ios" || state === "other") && (
          <Step icon={<Share />} device="iPhone (Safari)">
            Tekan butang Kongsi (Share), kemudian pilih “Tambah ke Skrin Utama” (Add to Home Screen).
          </Step>
        )}
      </CardContent>
    </Card>
  );
}

function Step({ icon, device, children }: { icon: React.ReactNode; device: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 shrink-0 text-muted-foreground [&_svg]:size-5" aria-hidden="true">{icon}</span>
      <div className="min-w-0">
        <p className="font-semibold">{device}</p>
        <p className="text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}
