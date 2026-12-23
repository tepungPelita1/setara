"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, RotateCcw } from "lucide-react";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { ReceiptView } from "@/components/setara/receipt-view";
import { LateMarker, StatusIcon } from "@/components/setara/status";
import { useSheet } from "@/components/setara/use-sheet";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { monthLabel } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { cn } from "@/lib/utils";
import { EntryDetails } from "./entry-details";
import { entryMeta, type HistoryEntry, type HistoryMonth } from "./history";

/** Month cards. A row opens the details; the sheet follows the row if the data refreshes. */
export function HistoryList({ months, today, isRecipient }: { months: HistoryMonth[]; today: string; isRecipient: boolean }) {
  const [open, setOpen] = useSheet();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected = months.flatMap((m) => m.entries).find((e) => e.key === selectedKey);

  return (
    <>
      {months.map(({ month, entries }) => (
        <Card key={month}>
          <CardHeader><CardTitle>{monthLabel(month)}</CardTitle></CardHeader>
          <CardContent>
            <ul className="-mx-2 -my-1 flex flex-col">
              {entries.map((entry) => (
                <li key={entry.key}><Row entry={entry} today={today} onOpen={() => { setSelectedKey(entry.key); setOpen(true); }} /></li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
      <BottomSheet
        open={open && !!selected} onOpenChange={setOpen}
        title={selected?.billName ?? "Butiran"} description={selected && monthLabel(selected.billingMonth)}
        footer={(selected?.state === "unpaid" || selected?.state === "overdue") && <PayLink entry={selected} isRecipient={isRecipient} />}
      >
        {selected && (
          <div className="flex flex-col gap-4">
            <EntryDetails entry={selected} today={today} />
            {selected.payment && <ReceiptView paymentId={selected.payment.id} />}
          </div>
        )}
      </BottomSheet>
    </>
  );
}

function Row({ entry, today, onOpen }: { entry: HistoryEntry; today: string; onOpen: () => void }) {
  const { state, payment } = entry;
  return (
    <button
      type="button" onClick={onOpen}
      className="flex min-h-14 w-full items-center gap-3 rounded-item px-2 py-2 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="relative shrink-0">
        {state === "reset" ? <RotateCcw className="size-[22px] p-0.5 text-muted-foreground" aria-hidden="true" /> : <StatusIcon status={state} className="size-[22px]" />}
        {state === "paid" && payment?.late && <LateMarker className="absolute -top-1 -right-1" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold break-words">{entry.billName}</span>
        <span className={cn("line-clamp-2 text-xs break-words tabular-nums", state === "overdue" ? "font-semibold text-status-overdue-fg" : "text-muted-foreground")}>
          {entryMeta(entry, today)}
        </span>
      </span>
      <span className={cn("shrink-0 text-sm font-semibold tabular-nums", state === "reset" && "text-muted-foreground line-through")}>{formatRM(entry.amountSen)}</span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  );
}

function PayLink({ entry, isRecipient }: { entry: HistoryEntry; isRecipient: boolean }) {
  if (isRecipient) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">Anda penerima bayaran. Anda atau admin lain boleh rekod bahagian ini di skrin Rumah.</p>
        <Link href={`/rumah?bulan=${entry.billingMonth.slice(0, 7)}`} className={buttonVariants({ variant: "outline" })}>Buka Rumah</Link>
      </div>
    );
  }
  return (
    <Link href={`/bayar/${entry.obligationId}`} className={cn(buttonVariants({ size: "lg" }), "w-full tabular-nums")}>
      Bayar {entry.billName} · {formatRM(entry.amountSen)}
    </Link>
  );
}
