import type { ReactNode } from "react";
import { ImageOff, Wallet } from "lucide-react";
import { CopyButton } from "@/components/setara/copy-button";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import type { Occupant, Recipient } from "@/lib/data/types";

/** What everyone sees on the payment screen today. */
export function CurrentRecipient({ recipient, person, qrUrl }: { recipient: Recipient; person: Occupant | undefined; qrUrl: string | null }) {
  if (!person) {
    return (
      <Card>
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><Wallet /></EmptyMedia>
              <EmptyTitle>Belum ada penerima bayaran</EmptyTitle>
              <EmptyDescription>Penghuni tak nampak QR atau akaun semasa membayar sehingga penerima ditetapkan.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Penerima bayaran</CardTitle>
        <CardDescription>Dipapar kepada semua penghuni di skrin bayar.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <OccupantAvatar occupant={person} />
          <div className="min-w-0">
            <p className="font-semibold break-words">{person.fullName}</p>
            <p className="text-xs text-muted-foreground">Ketua rumah</p>
          </div>
        </div>
        {qrUrl ? (
          // White in both themes: a QR code on a dark tile does not scan.
          <div className="mx-auto w-full max-w-60 rounded-item border bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- private, short-lived URL; must not go through the image cache */}
            <img src={qrUrl} alt={`QR DuitNow ${person.fullName}`} className="aspect-square w-full object-contain" />
          </div>
        ) : (
          <p className="flex items-center gap-2 rounded-item bg-muted px-4 py-3 text-sm text-muted-foreground">
            <ImageOff className="size-4 shrink-0" aria-hidden="true" />Gambar QR tak dapat dibuka. Muat naik semula.
          </p>
        )}
        <DetailList>
          <DetailRow label="Nama akaun">{recipient.accountName ?? <Missing />}</DetailRow>
          <DetailRow label="Bank">{recipient.bankName ?? <Missing />}</DetailRow>
          <DetailRow label="No. akaun">
            {recipient.accountNumber ? (
              <span className="flex items-center justify-end gap-1">
                <span className="break-all">{recipient.accountNumber}</span>
                <CopyButton value={recipient.accountNumber} what="Nombor akaun" />
              </span>
            ) : <Missing />}
          </DetailRow>
        </DetailList>
      </CardContent>
    </Card>
  );
}

function Missing(): ReactNode {
  return <span className="font-normal text-muted-foreground">Tidak diisi</span>;
}
