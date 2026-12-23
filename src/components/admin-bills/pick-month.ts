import type { BillingMonth } from "@/lib/data/types";

/** Month from `?bulan=YYYY-MM`. Anything unknown falls back to the current month. */
export function pickMonth(param: string | string[] | undefined, months: BillingMonth[], current: BillingMonth): BillingMonth {
  const wanted = `${typeof param === "string" ? param : ""}-01`;
  return months.includes(wanted) ? wanted : current;
}
