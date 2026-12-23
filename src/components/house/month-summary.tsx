import type { ReactNode } from "react";
import { StatusIcon } from "@/components/setara/status";
import { Card, CardContent } from "@/components/ui/card";
import type { Bill } from "@/lib/data/types";
import { formatRM } from "@/lib/money";
import type { HouseMatrix } from "./types";

const sum = (bills: Bill[], pick: (b: Bill) => number | null) => bills.reduce((total, b) => total + (pick(b) ?? 0), 0);

export function collectionTotals(bills: Bill[]) {
  const collected = sum(bills, (b) => b.collectedSen);
  const outstanding = sum(bills, (b) => b.outstandingSen);
  return { collected, outstanding, expected: collected + outstanding, surplus: sum(bills, (b) => b.surplusSen), overdue: sum(bills, (b) => b.overdueCount) };
}

/** Occupants with a share this month, and how many of them have paid every share they have. */
export function settledCount(matrix: HouseMatrix) {
  const shares = matrix.rows.map((r) => r.cells.filter((c) => c?.obligationId)).filter((cells) => cells.length > 0);
  return { settled: shares.filter((cells) => cells.every((c) => c?.status === "paid")).length, total: shares.length };
}

export function MonthSummary({ bills, matrix }: { bills: Bill[]; matrix: HouseMatrix }) {
  const { collected, outstanding, expected, surplus, overdue } = collectionTotals(bills);
  const { settled, total } = settledCount(matrix);
  return (
    <Card aria-label="Ringkasan kutipan">
      <CardContent>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Dikutip" value={formatRM(collected)}>daripada {formatRM(expected)}</Stat>
          <Stat label="Tertunggak" value={formatRM(outstanding)}>
            {overdue > 0
              ? <span className="inline-flex items-center gap-1"><StatusIcon status="overdue" className="size-3.5" />{overdue} lewat</span>
              : "tiada lewat"}
          </Stat>
          <Stat label="Lunas semua" value={total === 0 ? "—" : `${settled}/${total}`}>penghuni</Stat>
          <Stat label="Lebihan" value={formatRM(surplus)}>masuk akaun rumah</Stat>
        </dl>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="type-heading tabular-nums">{value}</dd>
      <dd className="text-xs text-muted-foreground tabular-nums">{children}</dd>
    </div>
  );
}
