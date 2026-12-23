"use client";

import Link from "next/link";
import { STATUS_LABEL, StatusIcon } from "@/components/setara/status";
import type { BillingMonth, CellStatus, Instant, IsoDate } from "@/lib/data/types";
import { dueText, monthShort, mytDate, shortDate } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useCellSheet } from "./cell-sheet";
import type { HouseMatrix } from "./types";

export type MyBill = {
  billId: string;
  /** Null while the bill is Menunggu jumlah. */
  obligationId: string | null;
  name: string;
  month: BillingMonth;
  dueDate: IsoDate;
  status: CellStatus;
  amountSen: number | null;
  paidAt: Instant | null;
};

const ROW =
  "grid w-full grid-cols-[auto_1fr_auto] items-center gap-2.5 rounded-item bg-card px-3 py-2.5 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring";

/** The viewer's own bills. An unpaid one opens the payment page, the others their detail sheet. */
export function MyBills({ bills, matrix, meId, today }: { bills: MyBill[]; matrix: HouseMatrix; meId: string; today: IsoDate }) {
  const { show, sheet } = useCellSheet(matrix, today);
  return (
    <>
      <ul className="flex flex-col gap-2">
        {bills.map((bill) => (
          <li key={bill.billId}>
            {bill.obligationId && !bill.paidAt ? (
              <Link href={`/bayar/${bill.obligationId}`} className={ROW}><RowContent bill={bill} today={today} /></Link>
            ) : (
              <button type="button" aria-haspopup="dialog" className={ROW} onClick={() => show(bill.billId, meId)}><RowContent bill={bill} today={today} /></button>
            )}
          </li>
        ))}
      </ul>
      {sheet}
    </>
  );
}

function RowContent({ bill, today }: { bill: MyBill; today: IsoDate }) {
  const meta = bill.paidAt
    ? `Dibayar ${shortDate(mytDate(bill.paidAt))}`
    : bill.status === "pending" ? "Admin belum isi jumlah" : dueText(bill.dueDate, today);
  return (
    <>
      <StatusIcon status={bill.status} className="size-[22px]" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">
          {bill.name} <span className="font-normal text-muted-foreground">· {monthShort(bill.month).split(" ")[0]}</span>
        </span>
        <span className={cn("block text-xs", bill.status === "overdue" ? "font-semibold text-status-overdue-fg" : "text-muted-foreground")}>
          {bill.status === "unpaid" && <span className="sr-only">{STATUS_LABEL.unpaid}. </span>}{meta}
        </span>
      </span>
      <span className={cn("text-right text-sm tabular-nums", bill.amountSen === null ? "font-medium text-muted-foreground" : "font-semibold")}>
        {bill.amountSen === null ? "Menunggu" : formatRM(bill.amountSen)}
      </span>
    </>
  );
}
