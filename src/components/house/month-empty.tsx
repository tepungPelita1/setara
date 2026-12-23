import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { BillingMonth } from "@/lib/data/types";
import { monthLabel } from "@/lib/dates";

export function MonthEmpty({ month }: { month: BillingMonth }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Belum ada bil untuk {monthLabel(month)}</EmptyTitle>
        <EmptyDescription>Bil akan muncul di sini pada hari bil masing-masing.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
