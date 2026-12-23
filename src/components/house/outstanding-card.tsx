import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Category, IsoDate, Obligation } from "@/lib/data/types";
import { formatRM } from "@/lib/money";
import { cn } from "@/lib/utils";
import { MyBills, type MyBill } from "./my-bills";
import type { HouseMatrix } from "./types";

/**
 * Utama's hero: what the viewer owes across all months and the one bill to pay next.
 * `unpaid` is every unpaid share of theirs, oldest due date first; `matrix` is this month.
 */
export function OutstandingCard({ unpaid, categories, matrix, meId, today }: {
  unpaid: Obligation[]; categories: Category[]; matrix: HouseMatrix; meId: string; today: IsoDate;
}) {
  const nameOf = (code: Obligation["categoryCode"]) => categories.find((c) => c.code === code)?.name ?? code;
  const total = unpaid.reduce((sum, o) => sum + o.amountSen, 0);
  const late = unpaid.filter((o) => o.status === "overdue").length;
  const settled = settledThisMonth(matrix, meId);
  const allPaid = unpaid.length === 0 && settled.length > 0 && settled.every((b) => b.status === "paid");
  const urgent = unpaid.at(0);
  const bills: MyBill[] = [
    ...unpaid.map((o) => ({
      billId: o.billId, obligationId: o.id, name: nameOf(o.categoryCode), month: o.billingMonth, dueDate: o.dueDate,
      status: o.status, amountSen: o.amountSen, paidAt: null,
    })),
    ...settled,
  ];

  return (
    <Card variant="hero">
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm text-muted-foreground">Perlu dibayar</h2>
          <p className="type-display tabular-nums">{formatRM(total)}</p>
          <p className="text-sm text-muted-foreground tabular-nums">
            {unpaid.length === 0 ? "Tiada bil tertunggak" : `${unpaid.length} bil${late > 0 ? ` · ${late} lewat` : ""}`}
          </p>
        </div>
        {allPaid && (
          <Empty className="bg-card py-6">
            <EmptyHeader>
              <EmptyTitle>Semua bil bulan ini dah dibayar</EmptyTitle>
              <EmptyDescription>Terima kasih! Tiada apa perlu dibayar sekarang.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        {bills.length > 0 && <MyBills bills={bills} matrix={matrix} meId={meId} today={today} />}
        {urgent && (
          <Link href={`/bayar/${urgent.id}`} className={cn(buttonVariants({ size: "lg" }), "w-full tabular-nums")}>
            Bayar {nameOf(urgent.categoryCode)} · {formatRM(urgent.amountSen)}
          </Link>
        )}
      </CardContent>
    </Card>
  );
}

/** This month's bills that need nothing from the viewer now: waiting for an amount, then paid. */
function settledThisMonth(matrix: HouseMatrix, meId: string): MyBill[] {
  const cells = matrix.rows.find((r) => r.occupant.id === meId)?.cells ?? [];
  const rows = matrix.bills.flatMap((bill, i): MyBill[] => {
    const cell = cells[i];
    if (!cell || (cell.status !== "pending" && cell.status !== "paid")) return [];
    return [{
      billId: bill.id, obligationId: cell.obligationId, name: bill.name, month: matrix.month, dueDate: bill.dueDate,
      status: cell.status, amountSen: cell.amountSen, paidAt: cell.payment?.submittedAt ?? null,
    }];
  });
  const rank = (b: MyBill) => (b.status === "pending" ? 0 : 1);
  return rows.sort((a, b) => rank(a) - rank(b) || a.dueDate.localeCompare(b.dueDate));
}
