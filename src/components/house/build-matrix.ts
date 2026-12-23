import "server-only";
import type { Bill, BillingMonth, Category, CategoryCode, Obligation, Occupant, PaymentRecord } from "@/lib/data/types";
import { shortNames } from "@/lib/occupants";
import type { HouseMatrix, MatrixCell, MatrixPayment } from "./types";

const COLUMN_NAME: Record<CategoryCode, string> = { sewa: "Sewa", wifi: "WiFi", air: "Air", elektrik: "Elektrik" };

export type MatrixInput = {
  month: BillingMonth;
  me: Occupant;
  occupants: Occupant[];
  categories: Category[];
  /** `bills`, `obligations` and `payments` are the month's own rows. */
  bills: Bill[];
  obligations: Obligation[];
  payments: PaymentRecord[];
  recipientId: string | null;
};

/**
 * The occupant x bill matrix for one month. The result goes to the browser, so receipt
 * paths never enter it, and notes and payment ids only for the owner and admins.
 */
export function buildMatrix({ month, me, occupants, categories, bills, obligations, payments, recipientId }: MatrixInput): HouseMatrix {
  const names = shortNames(occupants);
  const obligationAt = new Map(obligations.map((o) => [`${o.billId}/${o.occupantId}`, o]));
  const hasShare = new Set(obligations.map((o) => o.occupantId));
  const paymentById = new Map(payments.map((p) => [p.id, p]));

  function toPayment(ob: Obligation): MatrixPayment | null {
    if (!ob.paymentId || !ob.submittedAt || !ob.method) return null;
    const record = paymentById.get(ob.paymentId);
    const mayRead = me.isAdmin || ob.occupantId === me.id;
    return {
      submittedAt: ob.submittedAt,
      paidLate: ob.paidLate,
      method: ob.method,
      recordedBy: ob.method === "admin_recorded" && record ? (names[record.submittedBy] ?? null) : null,
      details: mayRead ? { paymentId: ob.paymentId, note: record?.details?.note ?? null } : null,
    };
  }

  function toCell(bill: Bill, occupant: Occupant): MatrixCell | null {
    const ob = obligationAt.get(`${bill.id}/${occupant.id}`);
    if (ob) return { obligationId: ob.id, status: ob.status, amountSen: ob.amountSen, payment: toPayment(ob) };
    // Shares are created with the amount, for whoever is active then.
    if (bill.isPending && occupant.isActive) return { obligationId: null, status: "pending", amountSen: null, payment: null };
    return null;
  }

  return {
    month,
    viewer: { isAdmin: me.isAdmin, isRecipient: recipientId === me.id },
    bills: bills.map((b) => ({
      id: b.id,
      name: categories.find((c) => c.code === b.categoryCode)?.name ?? COLUMN_NAME[b.categoryCode],
      shortName: COLUMN_NAME[b.categoryCode],
      dueDate: b.dueDate, isPending: b.isPending, paidCount: b.paidCount, obligationCount: b.obligationCount,
    })),
    rows: occupants
      .filter((o) => o.isActive || hasShare.has(o.id))
      .map((o) => ({
        occupant: {
          id: o.id, name: names[o.id], fullName: o.fullName, displayOrder: o.displayOrder, isMe: o.id === me.id, isActive: o.isActive,
        },
        cells: bills.map((b) => toCell(b, o)),
      })),
  };
}
