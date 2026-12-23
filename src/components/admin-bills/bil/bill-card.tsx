"use client";

import { useLayoutEffect, useState } from "react";
import { ExternalLink, Lock, LockOpen, Pencil } from "lucide-react";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { StatusBadge, StatusIcon } from "@/components/setara/status";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { Bill, Category, IsoDate } from "@/lib/data/types";
import { longDate, mytDate, relativeDeadline, shortDate } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { waitingSince } from "../waiting-since";
import { AmountSheet } from "./amount-sheet";
import { DueDateSheet } from "./due-date-sheet";
import { StatementSheet } from "./statement-sheet";

/** One bill for the admin: its figures, whether the amount is locked, and what can still change. */
export function BillCard({ bill, category, statementUrl, activeCount, today, primary }: {
  bill: Bill; category: Pick<Category, "name" | "kind">; statementUrl: string | null; activeCount: number; today: IsoDate;
  /** The one bill on the screen whose "Isi jumlah" is the main action. */
  primary: boolean;
}) {
  const [sheet, setSheet] = useState<"amount" | "due" | "statement" | null>(null);
  useLayoutEffect(() => () => setSheet(null), []); // same reason as useSheet
  const name = category.name;
  const sheetProps = (kind: typeof sheet) => ({ bill, name, open: sheet === kind, onOpenChange: (open: boolean) => setSheet(open ? kind : null) });
  const counting = !bill.isPending && bill.paidCount < bill.obligationCount && bill.dueDate >= today;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{name}</CardTitle>
        <CardDescription>{category.kind === "fixed" ? "Bil tetap" : "Bil berubah"}</CardDescription>
        <CardAction>
          {bill.totalSen === null ? <StatusBadge status="pending" /> : <span className="font-semibold tabular-nums">{formatRM(bill.totalSen)}</span>}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <DetailList>
          {bill.shareSen !== null && <DetailRow label="Bahagian seorang">{formatRM(bill.shareSen)} × {bill.occupantCount} orang</DetailRow>}
          {bill.surplusSen !== null && <DetailRow label="Lebihan">{formatRM(bill.surplusSen)}</DetailRow>}
          <DetailRow label="Tarikh akhir">{longDate(bill.dueDate)}{counting && ` · ${relativeDeadline(bill.dueDate, today)}`}</DetailRow>
          {!bill.isPending && (
            <DetailRow label="Dah bayar">
              <span className="inline-flex flex-wrap items-center justify-end gap-x-2">
                {bill.paidCount}/{bill.obligationCount} orang
                {bill.overdueCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-status-overdue-fg"><StatusIcon status="overdue" className="size-4" />{bill.overdueCount} lewat</span>
                )}
              </span>
            </DetailRow>
          )}
          {(category.kind === "variable" || bill.statementPath) && (
            <DetailRow label="Penyata">
              {statementUrl ? (
                <a
                  href={statementUrl} target="_blank" rel="noreferrer" aria-label={`Lihat penyata ${name}`}
                  className="-my-3 inline-flex min-h-11 items-center gap-1.5 rounded-cell underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Lihat penyata<ExternalLink className="size-4" aria-hidden="true" />
                </a>
              ) : bill.statementPath ? "Tak dapat dibuka" : "Belum dimuat naik"}
            </DetailRow>
          )}
        </DetailList>
        <LockNote bill={bill} today={today} />
      </CardContent>
      <CardFooter className="flex-wrap gap-2">
        {bill.isPending ? (
          <Button variant={primary ? "default" : "outline"} aria-label={`Isi jumlah ${name}`} onClick={() => setSheet("amount")}>Isi jumlah</Button>
        ) : (
          <>
            {!bill.lockedAt && (
              <Button variant="outline" aria-label={`Ubah jumlah ${name}`} onClick={() => setSheet("amount")}><Pencil data-icon="inline-start" />Ubah jumlah</Button>
            )}
            <Button variant="outline" aria-label={`Ubah tarikh akhir ${name}`} onClick={() => setSheet("due")}>Ubah tarikh akhir</Button>
            <Button variant="outline" aria-label={`${bill.statementPath ? "Ganti" : "Muat naik"} penyata ${name}`} onClick={() => setSheet("statement")}>
              {bill.statementPath ? "Ganti penyata" : "Muat naik penyata"}
            </Button>
          </>
        )}
      </CardFooter>
      <AmountSheet {...sheetProps("amount")} activeCount={activeCount} today={today} />
      <DueDateSheet {...sheetProps("due")} today={today} />
      <StatementSheet {...sheetProps("statement")} />
    </Card>
  );
}

function LockNote({ bill, today }: { bill: Bill; today: IsoDate }) {
  const Icon = bill.lockedAt ? Lock : LockOpen;
  return (
    <p className="flex gap-2 text-xs text-muted-foreground">
      <Icon className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      {bill.isPending ? `${waitingSince(bill, today)}. Bil dibahagikan bila jumlah diisi.`
        : bill.lockedAt ? `Jumlah dikunci sejak ${shortDate(mytDate(bill.lockedAt))} kerana bayaran pertama dah dihantar. Tarikh akhir dan penyata masih boleh diubah.`
          : "Jumlah boleh diubah sehingga bayaran pertama dihantar."}
    </p>
  );
}
