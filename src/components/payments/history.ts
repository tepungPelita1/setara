// Turns an occupant's obligations and payments into rows for Sejarah and the pay page.
import type { BillingMonth, Category, IsoDate, Instant, Obligation, Occupant, PaymentMethod, PaymentRecord } from "@/lib/data/types";
import { mytDate, relativeDeadline, shortDate, shortDateTime } from "@/lib/dates";
import { shortNames } from "@/lib/occupants";

export type EntryPayment = {
  id: string;
  submittedAt: Instant;
  method: PaymentMethod;
  late: boolean;
  /** "Anda", "Admin (Amin)" or "Admin (anda)". */
  by: string;
  note: string | null;
  hasReceipt: boolean;
  reset: { at: Instant; by: string; reason: string | null } | null;
};

/** `reset` = a payment an admin put back to unpaid. It stays in the history. */
export type HistoryEntry = {
  key: string;
  state: "paid" | "unpaid" | "overdue" | "reset";
  obligationId: string;
  billName: string;
  billingMonth: BillingMonth;
  dueDate: IsoDate;
  amountSen: number;
  payment: EntryPayment | null;
};
export type HistoryMonth = { month: BillingMonth; entries: HistoryEntry[] };

type Names = { categories: Pick<Category, "code" | "name">[]; occupants: Pick<Occupant, "id" | "fullName">[]; meId: string };

export function buildHistory(obligations: Obligation[], payments: PaymentRecord[], names: Names): HistoryMonth[] {
  const short = shortNames(names.occupants);
  const nameOf = (id: string | null) => (id === names.meId ? "anda" : (id && short[id]) || "tidak diketahui");
  const billName = (o: Obligation) => names.categories.find((c) => c.code === o.categoryCode)?.name ?? o.categoryCode;

  const toPayment = (p: PaymentRecord): EntryPayment => ({
    id: p.id, submittedAt: p.submittedAt, method: p.method, late: p.paidLate,
    by: p.method === "admin_recorded" ? `Admin (${nameOf(p.submittedBy)})` : "Anda",
    note: p.details?.note ?? null,
    hasReceipt: p.details?.receiptPath != null,
    reset: p.voidedAt ? { at: p.voidedAt, by: `Admin (${nameOf(p.voidedBy)})`, reason: p.details?.voidReason ?? null } : null,
  });

  const months = new Map<BillingMonth, HistoryEntry[]>();
  for (const o of obligations) {
    const base = {
      obligationId: o.id, billName: billName(o), billingMonth: o.billingMonth, dueDate: o.dueDate,
    };
    const own = payments.filter((p) => p.obligationId === o.id);
    const active = own.find((p) => !p.voidedAt);
    const entries: HistoryEntry[] = [
      { ...base, key: o.id, state: active ? "paid" : o.status, amountSen: active?.amountSen ?? o.amountSen, payment: active ? toPayment(active) : null },
      ...own.filter((p) => p.voidedAt).map((p) => ({ ...base, key: p.id, state: "reset" as const, amountSen: p.amountSen, payment: toPayment(p) })),
    ];
    months.set(o.billingMonth, [...(months.get(o.billingMonth) ?? []), ...entries]);
  }
  return [...months].map(([month, entries]) => ({ month, entries })).sort((a, b) => b.month.localeCompare(a.month));
}

/** Total of payments sent in a calendar year (Malaysian time). Reset payments don't count. */
export function paidInYear(payments: PaymentRecord[], year: string): number {
  return payments
    .filter((p) => !p.voidedAt && mytDate(p.submittedAt).startsWith(`${year}-`))
    .reduce((sum, p) => sum + p.amountSen, 0);
}

/** The line under a row's bill name. Always names the status in words. */
export function entryMeta({ state, dueDate, payment }: HistoryEntry, today: IsoDate): string {
  if (state === "reset" && payment?.reset) {
    return `Diset semula ${shortDate(mytDate(payment.reset.at))}${payment.reset.reason ? `: ${payment.reset.reason}` : ""}`;
  }
  if (payment) {
    return [
      `Dibayar ${shortDateTime(payment.submittedAt)}`,
      payment.late && "selepas tarikh akhir",
      payment.method === "admin_recorded" && "direkod admin",
    ].filter(Boolean).join(" · ");
  }
  if (state === "paid") return "Dibayar"; // paid between the two reads; the next refresh has the details
  const deadline = relativeDeadline(dueDate, today);
  return state === "overdue" ? deadline : `Belum Bayar · ${deadline.toLowerCase()}`;
}
