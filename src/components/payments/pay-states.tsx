import Link from "next/link";
import { StatusBadge } from "@/components/setara/status";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { ObligationState } from "@/lib/data/types";
import { dueText, monthLabel } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { EntryDetails } from "./entry-details";
import type { HistoryEntry } from "./history";
import { ReceiptButton } from "./receipt-button";

/** What is owed and by when. A late bill is stated, not scolded. */
export function AmountCard({ label, amountSen, status, dueDate, today }: {
  label: string; amountSen: number; status: ObligationState; dueDate: string; today: string;
}) {
  return (
    <Card variant="hero">
      <CardContent className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="type-display tabular-nums">{formatRM(amountSen)}</p>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <StatusBadge status={status} />
          <span className="text-sm tabular-nums">{dueText(dueDate, today)}</span>
        </div>
        {status === "overdue" && <p className="text-sm text-muted-foreground">Bil ini masih boleh dibayar. Rekodnya akan ada tanda lewat.</p>}
      </CardContent>
    </Card>
  );
}

export function PaidCard({ entry, today }: { entry: HistoryEntry; today: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Bil ini dah ditanda Dibayar</CardTitle>
        <CardDescription>Satu bil hanya boleh dihantar sekali. Kalau ada yang tak betul, minta admin set semula bayaran.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <EntryDetails entry={entry} today={today} />
        <div className="flex flex-wrap gap-2">
          {entry.payment?.hasReceipt && (
            <ReceiptButton paymentId={entry.payment.id} description={`${entry.billName} · ${monthLabel(entry.billingMonth)}`} />
          )}
          <Link href="/" className={buttonVariants({ variant: "outline" })}>Kembali ke Utama</Link>
        </div>
      </CardContent>
    </Card>
  );
}

export function NoRecipientCard({ isAdmin }: { isAdmin: boolean }) {
  return isAdmin ? (
    <MessageCard title="Penerima bayaran belum ditetapkan" body="Tetapkan ketua rumah dan kod QR DuitNow dulu, baru penghuni boleh bayar." href="/urus/penerima" action="Tetapkan penerima" />
  ) : (
    <MessageCard title="Penerima bayaran belum ditetapkan" body="Admin belum isi kod QR dan akaun ketua rumah. Cuba lagi selepas admin tetapkan." href="/" action="Kembali ke Utama" />
  );
}

export function MessageCard({ title, body, href, action }: { title: string; body: string; href: string; action: string }) {
  return (
    <Card>
      <CardContent>
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{title}</EmptyTitle>
            <EmptyDescription>{body}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent><Link href={href} className={buttonVariants({ variant: "outline" })}>{action}</Link></EmptyContent>
        </Empty>
      </CardContent>
    </Card>
  );
}
