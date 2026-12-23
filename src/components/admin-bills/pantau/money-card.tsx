import type { ReactNode } from "react";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { StatusIcon } from "@/components/setara/status";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Bill, BillingMonth, Category, Obligation } from "@/lib/data/types";
import { monthShort } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { cn } from "@/lib/utils";
import { categoryName } from "./rows";

const sum = (bills: Bill[], pick: (bill: Bill) => number | null) => bills.reduce((total, b) => total + (pick(b) ?? 0), 0);

/** Money summary and per-bill collection for one month (PRD 12). */
export function MoneyCard({ month, bills, obligations, categories, className }: {
  month: BillingMonth; bills: Bill[]; obligations: Obligation[]; categories: Category[]; className?: string;
}) {
  const collected = sum(bills, (b) => b.collectedSen);
  const outstanding = sum(bills, (b) => b.outstandingSen);
  const overdue = sum(bills, (b) => b.overdueCount);
  const everyone = new Set(obligations.map((o) => o.occupantId)).size;
  const owing = new Set(obligations.filter((o) => o.status !== "paid").map((o) => o.occupantId)).size;
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Duit rumah</CardTitle>
        <CardAction className="text-xs text-muted-foreground">{monthShort(month)}</CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {bills.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Belum ada bil</EmptyTitle>
              <EmptyDescription>Bil dicipta sendiri pada hari bil setiap kategori.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Figure label="Perlu dikutip">{formatRM(collected + outstanding)}</Figure>
              <Figure label="Dikutip">{formatRM(collected)}</Figure>
              <Figure label="Belum dikutip">{formatRM(outstanding)}</Figure>
              <Figure label="Lewat">
                <span className={cn("flex items-center gap-1.5", overdue > 0 && "text-status-overdue-fg")}>
                  {overdue > 0 && <StatusIcon status="overdue" />}{overdue} bayaran
                </span>
              </Figure>
            </dl>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8">
              <ul className="flex flex-col gap-3">
                {bills.map((b) => <BillProgress key={b.id} bill={b} name={categoryName(categories, b)} />)}
              </ul>
              <DetailList>
                <DetailRow label="Perbelanjaan rumah">{formatRM(sum(bills, (b) => b.totalSen))}</DetailRow>
                <DetailRow label="Lebihan masuk akaun rumah">{formatRM(sum(bills, (b) => b.surplusSen))}</DetailRow>
                <DetailRow label="Dah bayar semua">{everyone - owing} orang</DetailRow>
                <DetailRow label="Belum bayar semua">{owing} orang</DetailRow>
              </DetailList>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-lg font-bold tracking-tight tabular-nums">{children}</dd>
    </div>
  );
}

function BillProgress({ bill, name }: { bill: Bill; name: string }) {
  return (
    <li className="flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span className="font-semibold">{name}</span>
        {bill.isPending ? (
          <span className="flex items-center gap-1.5 text-status-pending-fg"><StatusIcon status="pending" className="size-4" />Menunggu jumlah</span>
        ) : (
          <span className="text-muted-foreground tabular-nums">{bill.paidCount}/{bill.obligationCount} bayar · {formatRM(bill.collectedSen)}</span>
        )}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-primary" style={{ width: `${bill.obligationCount ? (bill.paidCount / bill.obligationCount) * 100 : 0}%` }} />
      </div>
    </li>
  );
}
