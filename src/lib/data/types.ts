// Domain types shared by every screen. They mirror the database views and tables
// (supabase/migrations) in camelCase, so the Supabase driver only has to map names.

/** ISO calendar date, `YYYY-MM-DD`, always in Asia/Kuala_Lumpur. */
export type IsoDate = string;
/** First day of the billing month, `YYYY-MM-01`. */
export type BillingMonth = string;
/** ISO 8601 instant (UTC). */
export type Instant = string;

export type CategoryCode = "sewa" | "wifi" | "air" | "elektrik";
export type ObligationState = "paid" | "unpaid" | "overdue";
/** What a matrix cell can show. `pending` = Menunggu jumlah. */
export type CellStatus = ObligationState | "pending";

export type Occupant = {
  id: string;
  username: string;
  fullName: string;
  phone: string | null;
  isAdmin: boolean;
  isActive: boolean;
  joinedOn: IsoDate;
  leftOn: IsoDate | null;
  /** 1-based. Sets the matrix row order and the avatar colour. */
  displayOrder: number;
  mustChangePassword: boolean;
};

export type Category = {
  code: CategoryCode;
  name: string;
  kind: "fixed" | "variable";
  billingDay: number;
  dueDay: number;
  /** Set for fixed categories, null for variable ones. */
  defaultAmountSen: number | null;
  sortOrder: number;
};

/** One row of the `bill_summary` view. */
export type Bill = {
  id: string;
  categoryCode: CategoryCode;
  billingMonth: BillingMonth;
  billedOn: IsoDate;
  dueDate: IsoDate;
  /** Null while the bill is Menunggu jumlah. */
  totalSen: number | null;
  shareSen: number | null;
  surplusSen: number | null;
  occupantCount: number | null;
  statementPath: string | null;
  /** Set by the first payment. The amount cannot change afterwards. */
  lockedAt: Instant | null;
  isPending: boolean;
  obligationCount: number;
  paidCount: number;
  overdueCount: number;
  collectedSen: number;
  outstandingSen: number;
};

/** One row of the `obligation_status` view. Status is derived, never stored. */
export type Obligation = {
  id: string;
  billId: string;
  occupantId: string;
  amountSen: number;
  categoryCode: CategoryCode;
  billingMonth: BillingMonth;
  dueDate: IsoDate;
  status: ObligationState;
  paidLate: boolean;
  paymentId: string | null;
  submittedAt: Instant | null;
  method: PaymentMethod | null;
};

export type PaymentMethod = "self_reported" | "admin_recorded";

export type PaymentRecord = {
  id: string;
  obligationId: string;
  billId: string;
  occupantId: string;
  categoryCode: CategoryCode;
  billingMonth: BillingMonth;
  dueDate: IsoDate;
  amountSen: number;
  method: PaymentMethod;
  submittedBy: string;
  submittedAt: Instant;
  paidLate: boolean;
  voidedAt: Instant | null;
  voidedBy: string | null;
  /** Null unless the viewer owns the payment or is an admin (PRD 11.2). */
  details: { receiptPath: string | null; note: string | null; voidReason: string | null } | null;
};

export type Recipient = {
  occupantId: string | null;
  qrPath: string | null;
  accountName: string | null;
  bankName: string | null;
  accountNumber: string | null;
};

export type NotificationKind =
  | "new_bill"
  | "bill_needs_amount"
  | "deadline_soon"
  | "overdue"
  | "payment_submitted"
  | "payment_reset"
  | "payment_recorded";

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  billId: string | null;
  paymentId: string | null;
  payload: {
    category_code?: CategoryCode;
    category_name?: string;
    amount_sen?: number;
    due_date?: IsoDate;
    billing_month?: BillingMonth;
    reason?: string;
    note?: string;
  };
  readAt: Instant | null;
  createdAt: Instant;
};

export type AuditEntry = {
  id: number;
  at: Instant;
  /** Null = the scheduled job. */
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  reason: string | null;
};

export type Bucket = "receipts" | "bill-statements" | "house-assets";
