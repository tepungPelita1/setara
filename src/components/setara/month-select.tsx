"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { BillingMonth } from "@/lib/data/types";
import { monthLabel } from "@/lib/dates";

/** Month switcher. The month lives in `?bulan=YYYY-MM`, so the page re-reads on the server. */
export function MonthSelect({ months, value }: { months: BillingMonth[]; value: BillingMonth }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  return (
    <Select
      items={months.map((m) => ({ value: m, label: monthLabel(m) }))}
      value={value}
      onValueChange={(next) => next && startTransition(() => router.replace(`${pathname}?bulan=${next.slice(0, 7)}`, { scroll: false }))}
    >
      <SelectTrigger size="sm" aria-label="Pilih bulan" aria-busy={pending}><SelectValue /></SelectTrigger>
      <SelectContent align="end" alignItemWithTrigger={false}>
        <SelectGroup>{months.map((m) => <SelectItem key={m} value={m}>{monthLabel(m)}</SelectItem>)}</SelectGroup>
      </SelectContent>
    </Select>
  );
}
