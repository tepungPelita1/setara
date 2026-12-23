// Builds the plain rows the Pantau lists show. Runs on the server.
import type { Bill, BillingMonth, Category, IsoDate, Obligation, ObligationState, Occupant, PaymentRecord } from "@/lib/data/types";
import { shortNames } from "@/lib/occupants";

export type Person = Pick<Occupant, "id" | "username" | "fullName" | "phone" | "displayOrder" | "isActive"> & { shortName: string };
export type OwedBill = {
  obligationId: string; category: string; month: BillingMonth; dueDate: IsoDate; amountSen: number; status: ObligationState;
};
export type OwedRow = { person: Person; owed: OwedBill[]; totalSen: number; overdueCount: number };
export type PaymentRow = {
  payment: PaymentRecord; person: Person; category: string; submittedByName: string; voidedByName: string | null;
};

export function toPeople(occupants: Occupant[]): Map<string, Person> {
  const names = shortNames(occupants);
  return new Map(occupants.map(({ id, username, fullName, phone, displayOrder, isActive }) => [
    id, { id, username, fullName, phone, displayOrder, isActive, shortName: names[id] },
  ]));
}

/** Unpaid obligations of every month by occupant, most overdue first. Includes occupants who have left. */
export function owedRows(unpaid: Obligation[], people: Map<string, Person>, categories: Category[]): OwedRow[] {
  const rows: OwedRow[] = [];
  for (const person of people.values()) {
    const mine = unpaid.filter((o) => o.occupantId === person.id);
    if (mine.length === 0) continue;
    rows.push({
      person,
      owed: mine.map((o) => ({
        obligationId: o.id, category: categoryName(categories, o), month: o.billingMonth, dueDate: o.dueDate, amountSen: o.amountSen, status: o.status,
      })),
      totalSen: mine.reduce((sum, o) => sum + o.amountSen, 0),
      overdueCount: mine.filter((o) => o.status === "overdue").length,
    });
  }
  return rows.sort((a, b) => b.overdueCount - a.overdueCount || b.totalSen - a.totalSen);
}

export function paymentRows(payments: PaymentRecord[], people: Map<string, Person>, categories: Category[]): PaymentRow[] {
  return payments.flatMap((payment) => {
    const person = people.get(payment.occupantId);
    if (!person) return [];
    return [{
      payment, person, category: categoryName(categories, payment),
      submittedByName: people.get(payment.submittedBy)?.shortName ?? "admin",
      voidedByName: payment.voidedAt ? people.get(payment.voidedBy ?? "")?.shortName ?? "admin" : null,
    }];
  });
}

export function categoryName(categories: Category[], of: Pick<Bill, "categoryCode">): string {
  return categories.find((c) => c.code === of.categoryCode)?.name ?? of.categoryCode;
}
