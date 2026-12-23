"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { FileText } from "lucide-react";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { useSheet } from "@/components/setara/use-sheet";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { BillingMonth, IsoDate } from "@/lib/data/types";
import { monthShort, shortDateTime } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { cn } from "@/lib/utils";
import { PaymentDetail } from "./payment-detail";
import type { PaymentRow } from "./rows";

const FIRST = 8;
const LAPTOP = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(LAPTOP);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
/** Decided in JS, not CSS, so a phone never loads the receipt of the hidden side panel. */
const useIsLaptop = () => useSyncExternalStore(subscribe, () => window.matchMedia(LAPTOP).matches, () => false);

/**
 * The month's payments, newest first. A receipt opens in a drawer, or from 1024px in the panel
 * beside the list. `before` and `after` are the cards that share the list's column.
 */
export function PaymentsBoard({ rows, month, today, before, after }: {
  rows: PaymentRow[]; month: BillingMonth; today: IsoDate; before: ReactNode; after: ReactNode;
}) {
  const laptop = useIsLaptop();
  const [open, setOpen] = useSheet();
  const [picked, setPicked] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const selected = rows.find((r) => r.payment.id === picked) ?? rows[0] ?? null;
  const shown = all ? rows : rows.slice(0, FIRST);

  return (
    <>
      <div className="flex min-w-0 flex-col gap-4">
        {before}
        <Card>
          <CardHeader>
            <CardTitle>Bayaran baru masuk</CardTitle>
            <CardDescription>Dilaporkan sendiri oleh penghuni. Semak resit dengan akaun bank anda.</CardDescription>
            <CardAction className="text-xs text-muted-foreground">{monthShort(month)}</CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {rows.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>Belum ada bayaran</EmptyTitle>
                  <EmptyDescription>Bayaran untuk bil {monthShort(month)} akan muncul di sini.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="flex flex-col gap-1">
                {shown.map((row) => (
                  <li key={row.payment.id}>
                    <PaymentButton
                      row={row} active={laptop && row === selected}
                      onOpen={() => { setPicked(row.payment.id); if (!laptop) setOpen(true); }}
                    />
                  </li>
                ))}
              </ul>
            )}
            {rows.length > FIRST && (
              <Button variant="ghost" onClick={() => setAll(!all)}>{all ? "Tunjuk yang terbaru sahaja" : `Tunjuk semua ${rows.length} bayaran`}</Button>
            )}
          </CardContent>
        </Card>
        {after}
      </div>

      <aside className="sticky top-8 hidden lg:block" aria-label="Resit dipilih">
        <Card className="max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <CardHeader><CardTitle>Resit</CardTitle></CardHeader>
          <CardContent>
            {!selected ? <p className="text-sm text-muted-foreground">Belum ada resit untuk bulan ini.</p>
              : laptop && <PaymentDetail key={selected.payment.id} row={selected} today={today} />}
          </CardContent>
        </Card>
      </aside>

      <BottomSheet open={open && !laptop} onOpenChange={setOpen} title="Resit" description={selected ? `${selected.person.shortName} · ${selected.category}` : undefined}>
        {selected && <PaymentDetail key={selected.payment.id} row={selected} today={today} onReset={() => setOpen(false)} />}
      </BottomSheet>
    </>
  );
}

function PaymentButton({ row: { payment, person, category }, active, onOpen }: { row: PaymentRow; active: boolean; onOpen: () => void }) {
  return (
    <button
      type="button" onClick={onOpen} aria-current={active || undefined}
      className={cn(
        "flex min-h-11 w-full items-center gap-3 rounded-item px-2 py-2 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        active && "bg-accent",
      )}
    >
      <OccupantAvatar occupant={person} size="default" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm"><b>{person.shortName}</b> · {category}</span>
        <span className="block text-xs text-muted-foreground tabular-nums">
          {shortDateTime(payment.submittedAt)}
          {payment.paidLate && " · lewat"}
          {payment.method === "admin_recorded" && " · direkod admin"}
          {payment.voidedAt && " · diset semula"}
        </span>
      </span>
      <span className={cn("text-sm font-semibold tabular-nums", payment.voidedAt && "text-muted-foreground line-through")}>{formatRM(payment.amountSen)}</span>
      <FileText className={cn("size-4 shrink-0 text-muted-foreground", !payment.details?.receiptPath && "invisible")} aria-hidden="true" />
    </button>
  );
}
