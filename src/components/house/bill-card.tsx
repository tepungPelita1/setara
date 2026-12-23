import { FileText } from "lucide-react";
import { StatusBadge } from "@/components/setara/status";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Bill } from "@/lib/data/types";
import { shortDate } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { cn } from "@/lib/utils";

/** One bill of the month. `statementUrl` is a short-lived link to the original statement. */
export function BillCard({ bill, name, statementUrl }: { bill: Bill; name: string; statementUrl: string | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{name}</CardTitle>
        <CardDescription className="text-xs tabular-nums">Bil {shortDate(bill.billedOn)} · tarikh akhir {shortDate(bill.dueDate)}</CardDescription>
        <CardAction>
          {bill.isPending
            ? <StatusBadge status="pending" />
            : <span className="text-sm font-semibold tabular-nums">{bill.paidCount}/{bill.obligationCount} bayar</span>}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {bill.totalSen === null || bill.shareSen === null ? (
          <p className="text-sm text-muted-foreground">Admin akan isi jumlah bila penyata sampai.</p>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-2">
              <Amount label="Jumlah bil" sen={bill.totalSen} />
              <Amount label={`Seorang (${bill.occupantCount})`} sen={bill.shareSen} />
            </dl>
            {!!bill.surplusSen && <p className="text-xs text-muted-foreground tabular-nums">Lebihan {formatRM(bill.surplusSen)} masuk akaun rumah</p>}
          </>
        )}
        {statementUrl && (
          <a href={statementUrl} target="_blank" rel="noreferrer" aria-label={`Lihat penyata ${name}`} className={cn(buttonVariants({ variant: "secondary" }), "self-start")}>
            <FileText data-icon="inline-start" />Lihat penyata
          </a>
        )}
        {bill.statementPath && !statementUrl && <p className="text-xs text-muted-foreground">Penyata tak dapat dibuka sekarang. Muat semula halaman.</p>}
      </CardContent>
    </Card>
  );
}

function Amount({ label, sen }: { label: string; sen: number }) {
  return (
    <div className="rounded-item bg-muted/60 px-3 py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-semibold tabular-nums">{formatRM(sen)}</dd>
    </div>
  );
}
