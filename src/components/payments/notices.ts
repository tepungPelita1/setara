// Wording and destination of each inbox notification (PRD 15).
import type { AppNotification, BillingMonth, Bill, Category, IsoDate, Instant, NotificationKind, Obligation } from "@/lib/data/types";
import { addDays, monthShort, mytDate, mytTime, shortDate, shortDateTime } from "@/lib/dates";
import { formatRM } from "@/lib/money";

export type Notice = { id: string; kind: NotificationKind; text: string; href: string; when: string; unread: boolean };

type Context = {
  categories: Pick<Category, "code" | "name">[];
  bills: Pick<Bill, "id" | "billingMonth">[];
  /** The reader's own unpaid obligations. */
  unpaid: Pick<Obligation, "id" | "billId">[];
  isAdmin: boolean;
  today: IsoDate;
};

export function toNotice(n: AppNotification, ctx: Context): Notice {
  // The database payload has no month for most kinds, so it comes from the bill.
  const month = n.payload.billing_month ?? ctx.bills.find((b) => b.id === n.billId)?.billingMonth;
  return {
    id: n.id, kind: n.kind, text: sentence(n, month, ctx), href: destination(n, month, ctx),
    when: noticeTime(n.createdAt, ctx.today), unread: !n.readAt,
  };
}

function sentence({ kind, payload }: AppNotification, month: BillingMonth | undefined, { categories }: Context): string {
  const name = payload.category_name ?? categories.find((c) => c.code === payload.category_code)?.name;
  const bill = [name ?? "rumah", month && monthShort(month)].filter(Boolean).join(" ");
  const amount = payload.amount_sen == null ? "" : ` (${formatRM(payload.amount_sen)})`;
  const due = payload.due_date && shortDate(payload.due_date);
  switch (kind) {
    case "new_bill": // every active occupant
      return `Bil ${bill} dah keluar${payload.amount_sen == null ? "" : `, bahagian anda ${formatRM(payload.amount_sen)}`}${due ? `, tarikh akhir ${due}` : ""}.`;
    case "bill_needs_amount": // admins only
      return `Bil ${bill} menunggu jumlah daripada admin.`;
    case "deadline_soon": // occupants who have not paid
      return due ? `Tarikh akhir bil ${bill}${amount} ialah ${due}.` : `Tarikh akhir bil ${bill}${amount} dah dekat.`;
    case "overdue": // the occupant who has not paid
      return `Bil ${bill}${amount} dah lewat${due ? `, tarikh akhirnya ${due}` : ""}.`;
    case "payment_submitted": // the occupant who sent it
      return `Bayaran anda untuk ${bill}${amount} dah dihantar.`;
    case "payment_reset": // the affected occupant
      return `Bayaran anda untuk ${bill}${amount} diset semula oleh admin${payload.reason ? `: “${payload.reason}”` : "."}`;
    case "payment_recorded": // the affected occupant
      return `Admin merekod bayaran ${bill}${amount} bagi pihak anda${payload.note ? `: “${payload.note}”` : "."}`;
  }
}

function destination({ kind, billId }: AppNotification, month: BillingMonth | undefined, { unpaid, isAdmin }: Context): string {
  const house = month ? `/rumah?bulan=${month.slice(0, 7)}` : "/rumah";
  const mine = unpaid.find((o) => o.billId === billId);
  switch (kind) {
    case "bill_needs_amount":
      return isAdmin ? "/urus/bil" : house;
    case "payment_submitted":
    case "payment_recorded":
      return "/sejarah";
    case "payment_reset":
      return mine ? `/bayar/${mine.id}` : "/sejarah";
    default:
      return mine ? `/bayar/${mine.id}` : house;
  }
}

/** "Hari ini, 21:14" · "Semalam, 09:10" · "7 Nov, 21:14" */
export function noticeTime(at: Instant, today: IsoDate): string {
  const day = mytDate(at);
  if (day === today) return `Hari ini, ${mytTime(at)}`;
  if (day === addDays(today, -1)) return `Semalam, ${mytTime(at)}`;
  return shortDateTime(at);
}
