// What the matrix and its detail sheet need, ready to send to the browser. Built by
// `buildMatrix` on the server, which leaves out anything the viewer may not see.
import type { BillingMonth, CellStatus, Instant, IsoDate, PaymentMethod } from "@/lib/data/types";

export type MatrixBill = {
  id: string;
  name: string;
  /** Column heading; has to fit a 47px column. */
  shortName: string;
  dueDate: IsoDate;
  isPending: boolean;
  paidCount: number;
  obligationCount: number;
};

export type MatrixOccupant = {
  id: string;
  /** Unique short name. */
  name: string;
  fullName: string;
  displayOrder: number;
  isMe: boolean;
  isActive: boolean;
};

export type MatrixPayment = {
  submittedAt: Instant;
  paidLate: boolean;
  method: PaymentMethod;
  /** Short name of the admin who recorded it, when an admin did. */
  recordedBy: string | null;
  /** Only for the owner and admins; null for everyone else (PRD 11.2). */
  details: { paymentId: string; note: string | null } | null;
};

export type MatrixCell = {
  /** Null while the bill is Menunggu jumlah. */
  obligationId: string | null;
  status: CellStatus;
  amountSen: number | null;
  payment: MatrixPayment | null;
};

export type MatrixRow = {
  occupant: MatrixOccupant;
  /** Same order as `bills`. Null when the occupant has no share of that bill. */
  cells: (MatrixCell | null)[];
};

export type HouseMatrix = {
  month: BillingMonth;
  viewer: { isAdmin: boolean; isRecipient: boolean };
  bills: MatrixBill[];
  rows: MatrixRow[];
};
