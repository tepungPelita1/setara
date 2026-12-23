import { Suspense } from "react";
import type { Metadata } from "next";
import { BillCard } from "@/components/admin-bills/bil/bill-card";
import { CategorySettings } from "@/components/admin-bills/bil/category-settings";
import { CreateMonthBills } from "@/components/admin-bills/bil/create-month-bills";
import { pickMonth } from "@/components/admin-bills/pick-month";
import { MonthSelect } from "@/components/setara/month-select";
import { ScreenSkeleton } from "@/components/setara/screen";
import { requireAdmin } from "@/lib/auth";
import { getRepository, type Bill, type CategoryCode } from "@/lib/data";
import { addMonths, monthShort, monthStart, todayMYT } from "@/lib/dates";

export const metadata: Metadata = { title: "Bil" };

export default function BilPage(props: PageProps<"/urus/bil">) {
  return <Suspense fallback={<ScreenSkeleton cards={3} />}><Bil searchParams={props.searchParams} /></Suspense>;
}

async function Bil({ searchParams }: Pick<PageProps<"/urus/bil">, "searchParams">) {
  await requireAdmin();
  const repo = await getRepository();
  const [{ bulan }, months, allBills, categories, occupants] = await Promise.all([
    searchParams, repo.listMonths(), repo.listBills(), repo.listCategories(), repo.listOccupants(),
  ]);
  const today = todayMYT();
  const thisMonth = monthStart(today);
  const month = pickMonth(bulan, months, thisMonth);
  const bills = allBills.filter((b) => b.billingMonth === month);
  const statementUrls = await Promise.all(bills.map((b) => (b.statementPath ? repo.signedUrl("bill-statements", b.statementPath) : null)));
  const missing = month === thisMonth ? categories.filter((c) => !hasBill(allBills, c.code, month)) : [];
  const firstPending = bills.find((b) => b.isPending)?.id;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="type-heading">Bil {month === thisMonth ? "bulan ini" : monthShort(month)}</h2>
        <MonthSelect months={months} value={month} />
      </div>
      {bills.length > 0 && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[repeat(2,minmax(0,1fr))]">
          {bills.map((bill, i) => {
            const category = categories.find((c) => c.code === bill.categoryCode);
            return category && (
              <BillCard
                key={bill.id} bill={bill} category={category} statementUrl={statementUrls[i]} today={today}
                activeCount={occupants.filter((o) => o.isActive).length} primary={bill.id === firstPending}
              />
            );
          })}
        </div>
      )}
      {missing.length > 0 && <CreateMonthBills missing={missing.map((c) => c.name)} />}
      <CategorySettings
        rows={categories.map((category) => {
          let nextMonth = thisMonth;
          while (hasBill(allBills, category.code, nextMonth)) nextMonth = addMonths(nextMonth, 1);
          return { category, nextMonth };
        })}
      />
    </div>
  );
}

const hasBill = (bills: Bill[], code: CategoryCode, month: string) => bills.some((b) => b.categoryCode === code && b.billingMonth === month);
