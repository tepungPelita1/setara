"use client";

import { KeyRound } from "lucide-react";
import { CopyButton } from "@/components/setara/copy-button";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** A new temporary password, shown once. Rendered only after an action, never on the server. */
export function Credentials({ name, username, tempPassword }: { name: string; username: string; tempPassword: string }) {
  const message = [
    `Hai ${name}, ini akaun Setara anda.`,
    `Username: ${username}`,
    `Password sementara: ${tempPassword}`,
    `Log masuk di ${window.location.origin}/log-masuk, kemudian tetapkan password baharu.`,
  ].join("\n");
  return (
    <div className="flex flex-col gap-4">
      <Alert>
        <KeyRound />
        <AlertTitle>Password ini dipapar sekali sahaja</AlertTitle>
        <AlertDescription>Salin sebelum tutup. Kalau hilang, set semula password {name} untuk dapat yang baharu.</AlertDescription>
      </Alert>
      <DetailList>
        <DetailRow label="Username"><span className="font-mono break-all">{username}</span></DetailRow>
        <DetailRow label="Password">
          <span className="flex items-center justify-end gap-1">
            <span className="font-mono break-all">{tempPassword}</span>
            <CopyButton value={tempPassword} what="Password" />
          </span>
        </DetailRow>
      </DetailList>
      <div className="flex flex-col gap-1 rounded-item bg-muted/60 py-2 pr-2 pl-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">Mesej sedia dihantar</p>
          <CopyButton value={message} what="Mesej" />
        </div>
        <p className="pr-2 pb-2 text-sm break-words whitespace-pre-line text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
