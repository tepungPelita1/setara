import Link from "next/link";
import { StatusIcon } from "@/components/setara/status";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Bill, Category, IsoDate } from "@/lib/data/types";
import { monthLabel, monthShort } from "@/lib/dates";
import { waitingSince } from "../waiting-since";
import { categoryName } from "./rows";

/** Variable bills that still need an amount, from any month. */
export function PendingBills({ bills, categories, today }: { bills: Bill[]; categories: Category[]; today: IsoDate }) {
  if (bills.length === 0) return null;
  return (
    <Card>
      <CardHeader><CardTitle>Perlu tindakan</CardTitle></CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2">
          {bills.map((b, i) => {
            const name = categoryName(categories, b);
            return (
              <li key={b.id} className="flex items-center gap-3 rounded-item bg-muted/60 px-3 py-2.5">
                <StatusIcon status="pending" className="size-[22px]" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{name} {monthShort(b.billingMonth)}</p>
                  <p className="text-xs text-muted-foreground">{waitingSince(b, today)}</p>
                </div>
                <Link
                  href={`/urus/bil?bulan=${b.billingMonth.slice(0, 7)}`} aria-label={`Isi jumlah ${name} ${monthLabel(b.billingMonth)}`}
                  className={buttonVariants({ variant: i === 0 ? "default" : "outline" })}
                >
                  Isi jumlah
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
