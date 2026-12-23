import type { ReactNode } from "react";
import { Download } from "lucide-react";
import { CopyButton } from "@/components/setara/copy-button";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Recipient } from "@/lib/data/types";
import { senToInput } from "@/lib/money";
import { StableImage } from "./stable-image";

/** Step 1: where to send the money. The transfer itself happens in the occupant's bank app. */
export function TransferCard({ recipient, recipientName, qrUrl, amountSen }: {
  recipient: Recipient; recipientName: string; qrUrl: string | null; amountSen: number;
}) {
  const extension = recipient.qrPath?.match(/\.\w+$/)?.[0] ?? "";
  return (
    <Card>
      <CardHeader>
        <CardTitle>1. Pindah kepada {recipientName}</CardTitle>
        <CardDescription>Ketua rumah. Imbas QR atau salin nombor akaun ke app bank anda.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {qrUrl ? (
          <div className="flex flex-col items-center gap-3">
            {/* Always white, in dark mode too: scanners need the light quiet zone. */}
            <div className="w-full max-w-80 rounded-item bg-white p-3 ring-1 ring-border">
              <StableImage key={recipient.qrPath} src={qrUrl} alt={`Kod QR DuitNow ${recipientName}`} className="max-h-96 min-h-60 w-full object-contain" />
            </div>
            {/* The new tab matters when the file is on another origin: `download` is ignored there. */}
            <a href={qrUrl} download={`qr-duitnow${extension}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
              <Download data-icon="inline-start" />Simpan QR
            </a>
            <p className="text-center text-xs text-balance text-muted-foreground">Bayar dari telefon ini? Simpan QR, kemudian pilih gambar itu dalam app bank.</p>
          </div>
        ) : (
          <p className="rounded-item bg-muted px-4 py-3 text-sm text-muted-foreground">Kod QR tak dapat dibuka sekarang. Guna nombor akaun di bawah.</p>
        )}
        <DetailList>
          {recipient.accountName && <DetailRow label="Nama">{recipient.accountName}</DetailRow>}
          {recipient.bankName && <DetailRow label="Bank">{recipient.bankName}</DetailRow>}
          {recipient.accountNumber && (
            <CopyRow label="No. akaun" value={recipient.accountNumber.replace(/[\s-]/g, "")} what="Nombor akaun">{recipient.accountNumber}</CopyRow>
          )}
          <CopyRow label="Jumlah (RM)" value={senToInput(amountSen)} what="Jumlah">{senToInput(amountSen)}</CopyRow>
        </DetailList>
      </CardContent>
    </Card>
  );
}

function CopyRow({ label, value, what, children }: { label: string; value: string; what: string; children: ReactNode }) {
  return (
    <DetailRow label={label}>
      <span className="-my-1.5 -mr-3 flex items-center justify-end gap-1">
        <span className="min-w-0 break-words">{children}</span>
        <CopyButton value={value} what={what} />
      </span>
    </DetailRow>
  );
}
