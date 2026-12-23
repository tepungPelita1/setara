"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { StatusIcon } from "@/components/setara/status";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { BillingMonth, IsoDate } from "@/lib/data/types";
import { monthShort, monthStart } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useSheet } from "@/components/setara/use-sheet";
import { OwedSheet } from "./owed-sheet";
import type { OwedBill, OwedRow, Person } from "./rows";

/**
 * Who still owes money, over every month. Tapping a person lists their unpaid bills.
 * `houseHeadId` is set only when the viewer is the house head, whose own share needs no transfer.
 */
export function OutstandingCard({ rows, today, houseHeadId }: { rows: OwedRow[]; today: IsoDate; houseHeadId: string | null }) {
  const [open, setOpen] = useSheet();
  // The person is kept apart from `rows`: they drop out of it once their last bill is recorded.
  const [person, setPerson] = useState<Person | null>(null);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Belum bayar</CardTitle>
        <CardDescription>Semua bulan · {rows.length} orang</CardDescription>
        <CardAction className="text-sm font-semibold tabular-nums">{formatRM(rows.reduce((sum, r) => sum + r.totalSen, 0))}</CardAction>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Semua dah bayar</EmptyTitle>
              <EmptyDescription>Tiada bil tertunggak untuk sesiapa.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((row) => (
              <li key={row.person.id}>
                <OutstandingRow row={row} thisMonth={monthStart(today)} onOpen={() => { setPerson(row.person); setOpen(true); }} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      {person && (
        <OwedSheet
          ownShare={person.id === houseHeadId}
          open={open} onOpenChange={setOpen} person={person} today={today}
          owed={rows.find((r) => r.person.id === person.id)?.owed ?? []}
        />
      )}
    </Card>
  );
}

function OutstandingRow({ row: { person, owed, totalSen, overdueCount }, thisMonth, onOpen }: {
  row: OwedRow; thisMonth: BillingMonth; onOpen: () => void;
}) {
  const label = (b: OwedBill) => (b.month === thisMonth ? b.category : `${b.category} ${monthShort(b.month)}`);
  return (
    <button
      type="button" onClick={onOpen}
      className={cn(
        "flex w-full items-center gap-3 rounded-item px-3 py-2.5 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        overdueCount > 0 ? "bg-status-overdue-bg" : "bg-muted/60",
      )}
    >
      <OccupantAvatar occupant={person} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-semibold">
          {person.shortName}{!person.isActive && <span className="font-normal text-muted-foreground"> · tidak aktif</span>}
        </span>
        {overdueCount > 0 && (
          <span className="flex items-center gap-1 text-xs font-semibold text-status-overdue-fg">
            <StatusIcon status="overdue" className="size-3.5" />{overdueCount} lewat
          </span>
        )}
        <span className="text-xs text-muted-foreground">{owed.map(label).join(", ")}</span>
      </span>
      <span className="text-sm font-semibold tabular-nums">{formatRM(totalSen)}</span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  );
}
