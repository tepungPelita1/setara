import { Suspense } from "react";
import type { Metadata } from "next";
import { pickMonth } from "@/components/admin-bills/pick-month";
import { MoneyCard } from "@/components/admin-bills/pantau/money-card";
import { OutstandingCard } from "@/components/admin-bills/pantau/outstanding-card";
import { PaymentsBoard } from "@/components/admin-bills/pantau/payments-board";
import { PendingBills } from "@/components/admin-bills/pantau/pending-bills";
import { owedRows, paymentRows, toPeople } from "@/components/admin-bills/pantau/rows";
import { MonthSelect } from "@/components/setara/month-select";
import { ScreenSkeleton } from "@/components/setara/screen";
import { requireAdmin } from "@/lib/auth";
import { getRepository } from "@/lib/data";
import { monthStart, shortDate, todayMYT } from "@/lib/dates";

export const metadata: Metadata = { title: "Pantau" };

export default function PantauPage(props: PageProps<"/urus">) {
  return <Suspense fallback={<ScreenSkeleton cards={3} />}><Pantau searchParams={props.searchParams} /></Suspense>;
}

async function Pantau({ searchParams }: Pick<PageProps<"/urus">, "searchParams">) {
  const me = await requireAdmin();
  const repo = await getRepository();
  const [{ bulan }, months] = await Promise.all([searchParams, repo.listMonths()]);
  const today = todayMYT();
  const month = pickMonth(bulan, months, monthStart(today));
  const [occupants, categories, bills, unpaid, obligations, payments, recipient] = await Promise.all([
    repo.listOccupants(), repo.listCategories(), repo.listBills(), repo.listObligations({ unpaidOnly: true }),
    repo.listObligations({ month }), repo.listPayments({ month }), repo.getRecipient(),
  ]);
  const people = toPeople(occupants);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Hari ini {shortDate(today)}</p>
        <MonthSelect months={months} value={month} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <PaymentsBoard
          rows={paymentRows(payments, people, categories)} month={month} today={today}
          before={<OutstandingCard rows={owedRows(unpaid, people, categories)} today={today} houseHeadId={recipient.occupantId === me.id ? me.id : null} />}
          after={<PendingBills bills={bills.filter((b) => b.isPending)} categories={categories} today={today} />}
        />
        <MoneyCard
          month={month} bills={bills.filter((b) => b.billingMonth === month)} obligations={obligations} categories={categories}
          className="lg:order-first lg:col-span-2"
        />
      </div>
    </div>
  );
}
