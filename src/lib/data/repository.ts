import type {
  AppNotification, AuditEntry, Bill, BillingMonth, Bucket, Category, CategoryCode, IsoDate,
  Obligation, Occupant, PaymentRecord, Recipient,
} from "./types";

/**
 * Everything the app can read or change, always as the signed-in occupant.
 *
 * Each driver enforces the rules itself (who may see or do what) and throws `DataError`
 * with a SETARA_* code. Callers never re-check permissions for safety, only to decide
 * what to show. Method names follow the database RPCs in supabase/migrations.
 */
export interface Repository {
  // --- session -------------------------------------------------------------
  signIn(username: string, password: string): Promise<Occupant>;
  signOut(): Promise<void>;
  /** Null when signed out or deactivated. */
  me(): Promise<Occupant | null>;
  /** `currentPassword` is null only during the forced change at first login. */
  changePassword(currentPassword: string | null, newPassword: string): Promise<void>;

  // --- reads ---------------------------------------------------------------
  /** All occupants including inactive ones, by displayOrder. */
  listOccupants(): Promise<Occupant[]>;
  listCategories(): Promise<Category[]>;
  /** Months that have bills, newest first. Always contains the current month. */
  listMonths(): Promise<BillingMonth[]>;
  listBills(filter?: { month?: BillingMonth }): Promise<Bill[]>;
  /** By due date, oldest first. */
  listObligations(filter?: { month?: BillingMonth; occupantId?: string; unpaidOnly?: boolean }): Promise<Obligation[]>;
  /** Newest first, voided payments included. */
  listPayments(filter?: { month?: BillingMonth; occupantId?: string; limit?: number }): Promise<PaymentRecord[]>;
  getPayment(id: string): Promise<PaymentRecord | null>;
  getRecipient(): Promise<Recipient>;
  /** Own notifications, newest first. */
  listNotifications(limit?: number): Promise<AppNotification[]>;
  countUnread(): Promise<number>;
  /** Admin only. Newest first; pass the last id as `beforeId` for the next page. */
  listAudit(filter?: { limit?: number; beforeId?: number }): Promise<AuditEntry[]>;

  // --- files ---------------------------------------------------------------
  /** Validates and stores a file. `folder`: occupant id, bill id, or "recipient". Returns the path. */
  upload(bucket: Bucket, folder: string, file: File): Promise<string>;
  /** Short-lived URL, or null when the viewer may not read the file. */
  signedUrl(bucket: Bucket, path: string): Promise<string | null>;

  // --- payments ------------------------------------------------------------
  submitPayment(obligationId: string, receiptPath: string): Promise<string>;
  adminRecordPayment(obligationId: string, note: string, receiptPath?: string | null): Promise<string>;
  resetPayment(paymentId: string, reason: string): Promise<void>;
  markNotificationsRead(ids: string[]): Promise<number>;

  // --- bills (admin) -------------------------------------------------------
  createBillNow(code: CategoryCode, month?: BillingMonth): Promise<string>;
  setBillAmount(billId: string, input: { totalSen: number; dueDate?: IsoDate | null; statementPath?: string | null }): Promise<void>;
  setBillStatement(billId: string, statementPath: string): Promise<void>;
  setBillDueDate(billId: string, dueDate: IsoDate): Promise<void>;
  updateCategory(code: CategoryCode, input: { billingDay: number; dueDay: number; defaultAmountSen: number | null }): Promise<void>;

  // --- people (admin) ------------------------------------------------------
  setRecipient(input: { occupantId: string; qrPath: string; accountName: string | null; bankName: string | null; accountNumber: string | null }): Promise<void>;
  /** Returns the temporary password, shown to the admin once. */
  createOccupant(input: { username: string; fullName: string; phone: string | null; isAdmin: boolean }): Promise<{ id: string; tempPassword: string }>;
  resetPassword(occupantId: string): Promise<{ tempPassword: string }>;
  updateOccupant(id: string, input: { fullName: string; phone: string | null; joinedOn: IsoDate; leftOn: IsoDate | null }): Promise<void>;
  setOccupantAdmin(id: string, isAdmin: boolean): Promise<void>;
  setOccupantActive(id: string, isActive: boolean): Promise<void>;
}
