import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, CircleCheck, FileCheck, X } from "lucide-react";
import { isOwnReceiptPath } from "@/components/payments/shared-receipt";
import { FormAlert } from "@/components/setara/form-alert";
import { Screen, ScreenSkeleton } from "@/components/setara/screen";
import { STATUS_LABEL, StatusIcon } from "@/components/setara/status";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { requireUser } from "@/lib/auth";
import { getRepository, type IsoDate, type Obligation } from "@/lib/data";
import { ERROR_MESSAGES, errorMessage, type ErrorCode } from "@/lib/data/errors";
import { dueText, monthShort, todayMYT } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pilih bil" };

type Props = Pick<PageProps<"/kongsi/pilih">, "searchParams">;

/** Second step of the share target: which bill is the shared receipt for? */
export default function ChooseBillPage({ searchParams }: Props) {
  return (
    <main className="mx-auto w-full max-w-xl px-[max(16px,env(safe-area-inset-left))] pt-[max(16px,env(safe-area-inset-top))] pb-[calc(32px+env(safe-area-inset-bottom))]">
      <Suspense fallback={<ScreenSkeleton cards={1} />}><Content searchParams={searchParams} /></Suspense>
    </main>
  );
}

async function Content({ searchParams }: Props) {
  const me = await requireUser();
  const { resit, ralat } = await searchParams;
  const repo = await getRepository();
  const [unpaid, categories, storedUrl] = await Promise.all([
    repo.listObligations({ occupantId: me.id, unpaidOnly: true }),
    repo.listCategories(),
    isOwnReceiptPath(resit, me.id) ? repo.signedUrl("receipts", resit) : null,
  ]);
  const today = todayMYT();
  const receipt = storedUrl && typeof resit === "string" ? resit : null;
  const problem = receipt ? null : shareError(ralat);

  return (
    <Screen
      title="Pilih bil"
      aside={<Link href="/" aria-label="Tutup" className={buttonVariants({ variant: "ghost", size: "icon" })}><X /></Link>}
    >
      <FormAlert message={problem} />
      {unpaid.length === 0 ? <NothingToPay /> : (
        <>
          {receipt && (
            <Alert>
              <FileCheck />
              <AlertTitle>Resit dah diterima</AlertTitle>
              <AlertDescription>Bayaran belum dihantar. Pilih bil untuk resit ini.</AlertDescription>
            </Alert>
          )}
          <Card>
            <CardHeader><CardTitle>{receipt ? "Resit ini untuk bil mana?" : "Muat naik resit dari halaman bil"}</CardTitle></CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-2">
                {unpaid.map((o) => (
                  <li key={o.id}>
                    <BillLink obligation={o} name={categories.find((c) => c.code === o.categoryCode)?.name ?? "Bil"} receipt={receipt} today={today} />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </Screen>
  );
}

/** `ralat` comes from the address bar, so only the message of a known code is ever shown. */
function shareError(code: string | string[] | undefined): string {
  if (code === undefined) return ERROR_MESSAGES.SETARA_FILE_MISSING;
  if (typeof code !== "string" || !Object.hasOwn(ERROR_MESSAGES, code)) return errorMessage(null);
  return ERROR_MESSAGES[code as ErrorCode];
}

function BillLink({ obligation: o, name, receipt, today }: { obligation: Obligation; name: string; receipt: string | null; today: IsoDate }) {
  return (
    <Link
      href={receipt ? `/bayar/${o.id}?resit=${encodeURIComponent(receipt)}` : `/bayar/${o.id}`}
      className="grid min-h-14 grid-cols-[auto_1fr_auto_auto] items-center gap-2.5 rounded-item bg-muted/60 px-3 py-2.5 transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      <StatusIcon status={o.status} className="size-[22px]" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{name} <span className="font-normal text-muted-foreground">· {monthShort(o.billingMonth)}</span></span>
        <span className={cn("block text-xs", o.status === "overdue" ? "font-semibold text-status-overdue-fg" : "text-muted-foreground")}>
          {o.status === "unpaid" && <span className="sr-only">{STATUS_LABEL.unpaid}. </span>}{dueText(o.dueDate, today)}
        </span>
      </span>
      <span className="text-right text-sm font-semibold tabular-nums">{formatRM(o.amountSen)}</span>
      <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}

function NothingToPay() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon" aria-hidden="true"><CircleCheck /></EmptyMedia>
        <EmptyTitle>Tiada bil tertunggak</EmptyTitle>
        <EmptyDescription>Semua bil anda dah ditanda Dibayar. Tiada resit perlu dihantar sekarang.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent><Link href="/" className={buttonVariants({ size: "lg" })}>Ke Utama</Link></EmptyContent>
    </Empty>
  );
}
