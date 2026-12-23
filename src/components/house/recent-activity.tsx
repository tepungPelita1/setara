import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { StatusIcon } from "@/components/setara/status";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Category, Occupant, PaymentRecord } from "@/lib/data/types";
import { monthShort, shortDateTime } from "@/lib/dates";
import { shortNames } from "@/lib/occupants";

/** Latest payments in the house: who, which bill and when. Never links to a receipt. */
export function RecentActivity({ payments, occupants, categories, className }: {
  payments: PaymentRecord[]; occupants: Occupant[]; categories: Category[]; className?: string;
}) {
  const names = shortNames(occupants);
  return (
    <Card className={className}>
      <CardHeader><CardTitle>Aktiviti terkini</CardTitle></CardHeader>
      <CardContent>
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada bayaran dihantar.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {payments.map((p) => {
              const occupant = occupants.find((o) => o.id === p.occupantId);
              const bill = categories.find((c) => c.code === p.categoryCode)?.name;
              return occupant && (
                <li key={p.id} className="flex items-center gap-3">
                  <OccupantAvatar occupant={occupant} size="default" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm"><span className="font-semibold">{names[occupant.id]}</span> bayar {bill} {monthShort(p.billingMonth)}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {shortDateTime(p.submittedAt)}{p.paidLate && " · selepas tarikh akhir"}{p.method === "admin_recorded" && " · direkod admin"}
                    </p>
                  </div>
                  <StatusIcon status="paid" className="size-4" />
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
