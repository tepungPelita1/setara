import type { Bill, IsoDate } from "@/lib/data/types";
import { shortDate } from "@/lib/dates";

/** A bill created ahead of its billing day has not been waiting yet, so it names the date instead. */
export function waitingSince(bill: Bill, today: IsoDate): string {
  return bill.billedOn > today ? `Menunggu jumlah (tarikh bil ${shortDate(bill.billedOn)})` : `Menunggu jumlah sejak ${shortDate(bill.billedOn)}`;
}
