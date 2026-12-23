import { Suspense } from "react";
import { buildHistory, paidInYear } from "@/components/payments/history";
import { HistoryList } from "@/components/payments/history-list";
import { Screen, ScreenSkeleton } from "@/components/setara/screen";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { requireUser } from "@/lib/auth";
import { getRepository } from "@/lib/data";
import { todayMYT } from "@/lib/dates";
import { formatRM } from "@/lib/money";

export const metadata = { title: "Sejarah" };

export default function HistoryPage() {
  return <Suspense fallback={<div className="mx-auto w-full max-w-2xl"><ScreenSkeleton cards={3} /></div>}><Content /></Suspense>;
}

async function Content() {
  const me = await requireUser();
  const repo = await getRepository();
  const [obligations, payments, categories, occupants, recipient] = await Promise.all([
    repo.listObligations({ occupantId: me.id }), repo.listPayments({ occupantId: me.id }),
    repo.listCategories(), repo.listOccupants(), repo.getRecipient(),
  ]);
  const today = todayMYT();
  const year = today.slice(0, 4);
  const months = buildHistory(obligations, payments, { categories, occupants, meId: me.id });

  return (
    <Screen title="Sejarah" eyebrow="Bayaran anda" className="mx-auto w-full max-w-2xl">
      {months.length === 0 ? (
        <Card>
          <CardContent>
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Belum ada sejarah bayaran</EmptyTitle>
                <EmptyDescription>Bil dan bayaran anda akan muncul di sini selepas bil pertama dikeluarkan.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card variant="hero">
            <CardContent className="flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">Jumlah dibayar {year}</p>
              <p className="type-display tabular-nums">{formatRM(paidInYear(payments, year))}</p>
            </CardContent>
          </Card>
          <HistoryList months={months} today={today} isRecipient={recipient.occupantId === me.id} />
        </>
      )}
    </Screen>
  );
}
