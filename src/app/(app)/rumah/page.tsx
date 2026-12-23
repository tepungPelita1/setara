import { Suspense } from "react";
import type { Metadata } from "next";
import { BillCard } from "@/components/house/bill-card";
import { loadHouseMonth } from "@/components/house/load-house-month";
import { MonthEmpty } from "@/components/house/month-empty";
import { MonthSummary } from "@/components/house/month-summary";
import { PaymentMatrix } from "@/components/house/payment-matrix";
import { MonthSelect } from "@/components/setara/month-select";
import { Screen, ScreenSkeleton } from "@/components/setara/screen";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { getRepository } from "@/lib/data";
import { monthStart, todayMYT } from "@/lib/dates";

export const metadata: Metadata = { title: "Rumah" };

export default function RumahPage(props: PageProps<"/rumah">) {
  return <Suspense fallback={<ScreenSkeleton cards={3} />}><Rumah searchParams={props.searchParams} /></Suspense>;
}

async function Rumah({ searchParams }: Pick<PageProps<"/rumah">, "searchParams">) {
  const me = await requireUser();
  const repo = await getRepository();
  const [{ bulan }, months] = await Promise.all([searchParams, repo.listMonths()]);
  const today = todayMYT();
  const month = months.find((m) => m === `${bulan}-01`) ?? monthStart(today);

  const { bills, categories, matrix } = await loadHouseMonth(repo, me, month);
  const cards = await Promise.all(bills.map(async (bill) => ({
    bill,
    name: categories.find((c) => c.code === bill.categoryCode)?.name ?? bill.categoryCode,
    statementUrl: bill.statementPath ? await repo.signedUrl("bill-statements", bill.statementPath) : null,
  })));

  return (
    <Screen title="Rumah" aside={<MonthSelect months={months} value={month} />}>
      {bills.length === 0 ? (
        <Card><CardContent><MonthEmpty month={month} /></CardContent></Card>
      ) : (
        <>
          <MonthSummary bills={bills} matrix={matrix} />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
            <Card>
              <CardHeader><CardTitle>Status semua penghuni</CardTitle></CardHeader>
              <CardContent><PaymentMatrix matrix={matrix} today={today} /></CardContent>
            </Card>
            <div className="flex min-w-0 flex-col gap-4">
              {cards.map((c) => <BillCard key={c.bill.id} {...c} />)}
            </div>
          </div>
        </>
      )}
    </Screen>
  );
}
