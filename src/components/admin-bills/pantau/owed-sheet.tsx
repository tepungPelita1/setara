"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { RecordPaymentDialog } from "@/components/setara/record-payment-dialog";
import { StatusIcon } from "@/components/setara/status";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { IsoDate } from "@/lib/data/types";
import { dueText, monthShort } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useSheet } from "@/components/setara/use-sheet";
import type { OwedBill, Person } from "./rows";

/** One occupant's unpaid bills, with "Rekod bayaran" for cash or when they can't submit themselves. */
export function OwedSheet({ open, onOpenChange, person, owed, today, ownShare }: {
  open: boolean; onOpenChange: (open: boolean) => void; person: Person; owed: OwedBill[]; today: IsoDate; ownShare: boolean;
}) {
  const [confirming, setConfirming] = useSheet();
  const [picked, setPicked] = useState<OwedBill | null>(null);
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={person.fullName} description={person.phone ? `Tel: ${person.phone}` : `@${person.username}`}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-item bg-primary-soft px-4 py-3">
          <OccupantAvatar occupant={person} />
          <div>
            <p className="text-sm text-muted-foreground">Belum bayar{!person.isActive && " · tidak aktif"}</p>
            <p className="type-title tabular-nums">{formatRM(owed.reduce((sum, b) => sum + b.amountSen, 0))}</p>
          </div>
        </div>
        {owed.length === 0 ? (
          <Empty><EmptyHeader><EmptyTitle>{person.shortName} dah bayar semua</EmptyTitle></EmptyHeader></Empty>
        ) : (
          <ul className="flex flex-col gap-2">
            {owed.map((bill) => (
              <li key={bill.obligationId} className="flex items-center gap-3 rounded-item border px-3 py-2.5">
                <StatusIcon status={bill.status} className="size-[22px]" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{bill.category} <span className="font-normal text-muted-foreground">· {monthShort(bill.month)}</span></p>
                  <p className={cn("text-xs", bill.status === "overdue" ? "font-semibold text-status-overdue-fg" : "text-muted-foreground")}>{dueText(bill.dueDate, today)}</p>
                </div>
                <span className="text-sm font-semibold tabular-nums">{formatRM(bill.amountSen)}</span>
                <Button
                  variant="outline" aria-label={`Rekod bayaran ${bill.category} ${monthShort(bill.month)}`}
                  onClick={() => { setPicked(bill); setConfirming(true); }}
                >
                  Rekod
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">
          “Rekod” untuk bayaran tunai atau bila {person.shortName} tak dapat hantar sendiri. Wajib isi sebab, dan tindakan ini masuk log audit.
        </p>
      </div>
      {picked && (
        <RecordPaymentDialog
          open={confirming} onOpenChange={setConfirming} obligationId={picked.obligationId} name={person.shortName} ownShare={ownShare}
          bill={`${picked.category} ${monthShort(picked.month)} · ${formatRM(picked.amountSen)}`}
        />
      )}
    </BottomSheet>
  );
}
