import "server-only";
// Demo driver: the full Repository contract over the in-memory store. Rules and error
// codes follow the database RPCs so screens behave the same once Supabase is connected.
import { randomInt, randomUUID } from "node:crypto";
import { addMonths, deadlineAt, monthStart, todayMYT } from "@/lib/dates";
import { FILE_EXTENSION, FILE_RULES, sniffType } from "@/lib/files";
import { MAX_AMOUNT_SEN } from "@/lib/money";
import { DataError } from "../errors";
import type { Repository } from "../repository";
import type { Bill, Obligation, Occupant, PaymentRecord } from "../types";
import {
  activePayment, audit, categoryOf, createObligations, fileKey, generateBill, hashPassword, insertPayment, notify,
  verifyPassword, type DemoDb,
} from "./store";

/** Where the session token is kept (a cookie in the app, a variable in tests). */
export type SessionStore = {
  get(): Promise<string | null>;
  set(token: string): Promise<void>;
  clear(): Promise<void>;
};

const WORDS = ["rumah", "bilik", "dapur", "pintu", "kunci", "lampu", "tangga", "jendela"];
const tempPassword = () => `${WORDS[randomInt(WORDS.length)]}-${WORDS[randomInt(WORDS.length)]}-${randomInt(1000, 10000)}`;

export function createDemoRepository(db: DemoDb, session: SessionStore, now: () => number = Date.now): Repository {
  const nowIso = () => new Date(now()).toISOString();

  async function me(): Promise<Occupant | null> {
    const token = await session.get();
    const o = token ? db.occupants.find((x) => x.id === db.sessions.get(token)) : undefined;
    return o?.isActive ? { ...o } : null;
  }
  async function requireOccupant(): Promise<Occupant> {
    const o = await me();
    if (!o) throw new DataError("SETARA_NOT_SIGNED_IN");
    return o;
  }
  async function requireAdmin(): Promise<Occupant> {
    const o = await requireOccupant();
    if (!o.isAdmin) throw new DataError("SETARA_NOT_ADMIN");
    return o;
  }
  const occupantRow = (id: string) => {
    const o = db.occupants.find((x) => x.id === id);
    if (!o) throw new DataError("SETARA_NOT_FOUND");
    return o;
  };
  const billRow = (id: string) => {
    const b = db.bills.find((x) => x.id === id);
    if (!b) throw new DataError("SETARA_NOT_FOUND");
    return b;
  };
  const sortOrder = (code: string) => db.categories.find((c) => c.code === code)?.sortOrder ?? 99;
  const requireFile = (bucket: "receipts" | "bill-statements" | "house-assets", folder: string, path: string | null | undefined) => {
    if (!path || !path.startsWith(`${folder}/`) || !hasFile(bucket, path)) throw new DataError("SETARA_FILE_MISSING");
  };
  const hasFile = (bucket: Parameters<typeof fileKey>[0], path: string) => db.files.has(fileKey(bucket, path));
  const dropSessions = (occupantId: string) => {
    for (const [token, id] of db.sessions) if (id === occupantId) db.sessions.delete(token);
  };
  const activeAdmins = () => db.occupants.filter((o) => o.isAdmin && o.isActive);

  const toObligation = (row: DemoDb["obligations"][number]): Obligation => {
    const bill = billRow(row.billId);
    const p = activePayment(db, row.id);
    const deadline = deadlineAt(bill.dueDate);
    return {
      ...row, categoryCode: bill.categoryCode, billingMonth: bill.billingMonth, dueDate: bill.dueDate,
      status: p ? "paid" : now() >= deadline ? "overdue" : "unpaid",
      paidLate: p ? Date.parse(p.submittedAt) >= deadline : false,
      paymentId: p?.id ?? null, submittedAt: p?.submittedAt ?? null, method: p?.method ?? null,
    };
  };
  const toBill = (b: DemoDb["bills"][number]): Bill => {
    const obs = db.obligations.filter((o) => o.billId === b.id).map(toObligation);
    const sum = (paid: boolean) => obs.filter((o) => (o.status === "paid") === paid).reduce((s, o) => s + o.amountSen, 0);
    return {
      ...b, isPending: b.totalSen == null,
      surplusSen: b.totalSen == null ? null : b.shareSen! * b.occupantCount! - b.totalSen,
      obligationCount: obs.length, paidCount: obs.filter((o) => o.status === "paid").length,
      overdueCount: obs.filter((o) => o.status === "overdue").length,
      collectedSen: sum(true), outstandingSen: sum(false),
    };
  };
  const toPayment = (p: DemoDb["payments"][number], viewer: Occupant): PaymentRecord => {
    const ob = db.obligations.find((o) => o.id === p.obligationId)!;
    const bill = billRow(ob.billId);
    return {
      id: p.id, obligationId: ob.id, billId: bill.id, occupantId: ob.occupantId, categoryCode: bill.categoryCode,
      billingMonth: bill.billingMonth, dueDate: bill.dueDate, amountSen: p.amountSen, method: p.method,
      submittedBy: p.submittedBy, submittedAt: p.submittedAt, paidLate: Date.parse(p.submittedAt) >= deadlineAt(bill.dueDate),
      voidedAt: p.voidedAt, voidedBy: p.voidedBy,
      details: viewer.isAdmin || ob.occupantId === viewer.id ? { receiptPath: p.receiptPath, note: p.note, voidReason: p.voidReason } : null,
    };
  };
  const paymentPayload = (obligationId: string) => {
    const ob = toObligation(db.obligations.find((o) => o.id === obligationId)!);
    return {
      category_code: ob.categoryCode, category_name: categoryOf(db, ob.categoryCode).name,
      amount_sen: ob.amountSen, billing_month: ob.billingMonth,
    };
  };

  return {
    async signIn(username, password) {
      const o = db.occupants.find((x) => x.username === username.trim().toLowerCase());
      if (!o || !verifyPassword(password, db.passwords.get(o.id)!)) throw new DataError("SETARA_BAD_CREDENTIALS");
      if (!o.isActive) throw new DataError("SETARA_NOT_OCCUPANT");
      const token = randomUUID();
      db.sessions.set(token, o.id);
      await session.set(token);
      return { ...o };
    },
    async signOut() {
      const token = await session.get();
      if (token) db.sessions.delete(token);
      await session.clear();
    },
    me,
    async changePassword(currentPassword, newPassword) {
      const o = occupantRow((await requireOccupant()).id);
      const stored = db.passwords.get(o.id)!;
      if (currentPassword === null ? !o.mustChangePassword : !verifyPassword(currentPassword, stored)) {
        throw new DataError("SETARA_BAD_CREDENTIALS");
      }
      if (newPassword.length < 8) throw new DataError("SETARA_WEAK_PASSWORD");
      if (verifyPassword(newPassword, stored)) throw new DataError("SETARA_SAME_PASSWORD");
      db.passwords.set(o.id, hashPassword(newPassword));
      o.mustChangePassword = false;
      audit(db, o.id, "occupant.password_changed", "occupants", o.id, null, null);
    },

    async listOccupants() {
      await requireOccupant();
      return db.occupants.map((o) => ({ ...o })).sort((a, b) => a.displayOrder - b.displayOrder);
    },
    async listCategories() {
      await requireOccupant();
      return db.categories.map((c) => ({ ...c })).sort((a, b) => a.sortOrder - b.sortOrder);
    },
    async listMonths() {
      await requireOccupant();
      return [...new Set([monthStart(todayMYT(now())), ...db.bills.map((b) => b.billingMonth)])].sort().reverse();
    },
    async listBills({ month } = {}) {
      await requireOccupant();
      return db.bills.filter((b) => !month || b.billingMonth === month).map(toBill)
        .sort((a, b) => b.billingMonth.localeCompare(a.billingMonth) || sortOrder(a.categoryCode) - sortOrder(b.categoryCode));
    },
    async listObligations({ month, occupantId, unpaidOnly } = {}) {
      await requireOccupant();
      return db.obligations.filter((o) => !occupantId || o.occupantId === occupantId).map(toObligation)
        .filter((o) => (!month || o.billingMonth === month) && (!unpaidOnly || o.status !== "paid"))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || sortOrder(a.categoryCode) - sortOrder(b.categoryCode));
    },
    async listPayments({ month, occupantId, limit } = {}) {
      const viewer = await requireOccupant();
      return db.payments.map((p) => toPayment(p, viewer))
        .filter((p) => (!month || p.billingMonth === month) && (!occupantId || p.occupantId === occupantId))
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, limit);
    },
    async getPayment(id) {
      const viewer = await requireOccupant();
      const p = db.payments.find((x) => x.id === id);
      return p ? toPayment(p, viewer) : null;
    },
    async getRecipient() {
      await requireOccupant();
      return { ...db.recipient };
    },
    async listNotifications(limit = 50) {
      const viewer = await requireOccupant();
      return db.notifications.filter((n) => n.occupantId === viewer.id)
        .map(({ id, kind, billId, paymentId, payload, readAt, createdAt }) => ({ id, kind, billId, paymentId, payload, readAt, createdAt }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
    },
    async countUnread() {
      const viewer = await requireOccupant();
      return db.notifications.filter((n) => n.occupantId === viewer.id && !n.readAt).length;
    },
    async listAudit({ limit = 50, beforeId } = {}) {
      await requireAdmin();
      return db.audit.filter((a) => !beforeId || a.id < beforeId).sort((a, b) => b.id - a.id).slice(0, limit);
    },

    async upload(bucket, folder, file) {
      const viewer = await requireOccupant();
      if (!viewer.isAdmin && !(bucket === "receipts" && folder === viewer.id)) throw new DataError("SETARA_NOT_ADMIN");
      if (file.size > FILE_RULES[bucket].maxBytes) throw new DataError("SETARA_FILE_TOO_LARGE");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const type = sniffType(bytes);
      if (!type || !FILE_RULES[bucket].types.includes(type)) throw new DataError("SETARA_FILE_TYPE");
      const path = `${folder}/${randomUUID()}.${FILE_EXTENSION[type]}`;
      db.files.set(fileKey(bucket, path), { type, bytes });
      return path;
    },
    async signedUrl(bucket, path) {
      const viewer = await requireOccupant();
      if (bucket === "receipts" && !viewer.isAdmin && path.split("/")[0] !== viewer.id) return null;
      if (!hasFile(bucket, path)) return null;
      return `/api/fail-demo/${bucket}/${path}`;
    },

    async submitPayment(obligationId, receiptPath) {
      const viewer = await requireOccupant();
      const ob = db.obligations.find((o) => o.id === obligationId);
      if (!ob) throw new DataError("SETARA_NOT_FOUND");
      if (ob.occupantId !== viewer.id) throw new DataError("SETARA_NOT_OWNER");
      requireFile("receipts", viewer.id, receiptPath);
      const p = insertPayment(db, obligationId, { method: "self_reported", actorId: viewer.id, receiptPath, note: null, at: nowIso() });
      audit(db, viewer.id, "payment.submitted", "payments", p.id, null, { obligation_id: obligationId, amount_sen: p.amountSen, method: p.method });
      notify(db, viewer.id, "payment_submitted", ob.billId, p.id, paymentPayload(obligationId));
      return p.id;
    },
    async adminRecordPayment(obligationId, note, receiptPath = null) {
      const viewer = await requireAdmin();
      if (!note.trim()) throw new DataError("SETARA_REASON_REQUIRED");
      const ob = db.obligations.find((o) => o.id === obligationId);
      if (!ob) throw new DataError("SETARA_NOT_FOUND");
      if (receiptPath) requireFile("receipts", ob.occupantId, receiptPath);
      const p = insertPayment(db, obligationId, { method: "admin_recorded", actorId: viewer.id, receiptPath, note: note.trim(), at: nowIso() });
      audit(db, viewer.id, "payment.recorded", "payments", p.id, null, { obligation_id: obligationId, amount_sen: p.amountSen, method: p.method }, note.trim());
      notify(db, ob.occupantId, "payment_recorded", ob.billId, p.id, { ...paymentPayload(obligationId), note: note.trim() });
      return p.id;
    },
    async resetPayment(paymentId, reason) {
      const viewer = await requireAdmin();
      if (!reason.trim()) throw new DataError("SETARA_REASON_REQUIRED");
      const p = db.payments.find((x) => x.id === paymentId);
      if (!p) throw new DataError("SETARA_NOT_FOUND");
      if (p.voidedAt) throw new DataError("SETARA_ALREADY_VOIDED");
      Object.assign(p, { voidedAt: nowIso(), voidedBy: viewer.id, voidReason: reason.trim() });
      const ob = db.obligations.find((o) => o.id === p.obligationId)!;
      audit(db, viewer.id, "payment.reset", "payments", p.id, null, { obligation_id: ob.id, amount_sen: p.amountSen, method: p.method }, reason.trim());
      notify(db, ob.occupantId, "payment_reset", ob.billId, p.id, { ...paymentPayload(ob.id), reason: reason.trim() });
    },
    async markNotificationsRead(ids) {
      const viewer = await requireOccupant();
      const mine = db.notifications.filter((n) => n.occupantId === viewer.id && !n.readAt && ids.includes(n.id));
      for (const n of mine) n.readAt = nowIso();
      return mine.length;
    },

    async createBillNow(code, month) {
      const viewer = await requireAdmin();
      const current = monthStart(todayMYT(now()));
      const target = monthStart(month ?? current);
      if (target !== current && target !== addMonths(current, 1)) throw new DataError("SETARA_INVALID_MONTH");
      return generateBill(db, code, target, viewer.id).id;
    },
    async setBillAmount(billId, { totalSen, dueDate, statementPath }) {
      const viewer = await requireAdmin();
      const bill = billRow(billId);
      if (bill.lockedAt) throw new DataError("SETARA_BILL_LOCKED");
      if (!Number.isInteger(totalSen) || totalSen < 1 || totalSen > MAX_AMOUNT_SEN) throw new DataError("SETARA_INVALID_AMOUNT");
      if (dueDate && dueDate < bill.billedOn) throw new DataError("SETARA_INVALID_DATE");
      if (statementPath) requireFile("bill-statements", billId, statementPath);
      const old = { total_sen: bill.totalSen, due_date: bill.dueDate };
      if (dueDate) bill.dueDate = dueDate;
      if (statementPath) bill.statementPath = statementPath;
      createObligations(db, bill, totalSen);
      audit(db, viewer.id, "bill.amount_set", "bills", billId, old, { total_sen: totalSen, due_date: bill.dueDate });
    },
    async setBillStatement(billId, statementPath) {
      const viewer = await requireAdmin();
      const bill = billRow(billId);
      requireFile("bill-statements", billId, statementPath);
      const old = { statement_path: bill.statementPath };
      bill.statementPath = statementPath;
      audit(db, viewer.id, "bill.statement_set", "bills", billId, old, { statement_path: statementPath });
    },
    async setBillDueDate(billId, dueDate) {
      const viewer = await requireAdmin();
      const bill = billRow(billId);
      if (!dueDate || dueDate < bill.billedOn) throw new DataError("SETARA_INVALID_DATE");
      const old = { due_date: bill.dueDate };
      bill.dueDate = dueDate;
      audit(db, viewer.id, "bill.due_date_set", "bills", billId, old, { due_date: dueDate });
    },
    async updateCategory(code, { billingDay, dueDay, defaultAmountSen }) {
      const viewer = await requireAdmin();
      const c = categoryOf(db, code);
      const validDay = (d: number) => Number.isInteger(d) && d >= 1 && d <= 31;
      if (!validDay(billingDay) || !validDay(dueDay)) throw new DataError("SETARA_INVALID_DATE");
      const validAmount = defaultAmountSen != null && Number.isInteger(defaultAmountSen) && defaultAmountSen >= 1 && defaultAmountSen <= MAX_AMOUNT_SEN;
      if (c.kind === "variable" ? defaultAmountSen != null : !validAmount) throw new DataError("SETARA_INVALID_AMOUNT");
      const old = { billing_day: c.billingDay, due_day: c.dueDay, default_amount_sen: c.defaultAmountSen };
      Object.assign(c, { billingDay, dueDay, defaultAmountSen });
      audit(db, viewer.id, "category.updated", "bill_categories", code, old, { billing_day: billingDay, due_day: dueDay, default_amount_sen: defaultAmountSen });
    },

    async setRecipient(input) {
      const viewer = await requireAdmin();
      const target = occupantRow(input.occupantId);
      if (!target.isAdmin || !target.isActive) throw new DataError("SETARA_RECIPIENT_NOT_ADMIN");
      requireFile("house-assets", "recipient", input.qrPath);
      const snake = (r: typeof db.recipient) => ({
        occupant_id: r.occupantId, qr_path: r.qrPath, account_name: r.accountName, bank_name: r.bankName, account_number: r.accountNumber,
      });
      const old = snake(db.recipient);
      db.recipient = { ...input };
      audit(db, viewer.id, "recipient.updated", "payment_recipient", "true", old, snake(db.recipient));
    },
    async createOccupant({ username, fullName, phone, isAdmin }) {
      const viewer = await requireAdmin();
      if (db.occupants.some((o) => o.username === username)) throw new DataError("SETARA_USERNAME_TAKEN");
      const id = randomUUID();
      const password = tempPassword();
      db.occupants.push({
        id, username, fullName, phone, isAdmin, isActive: true, joinedOn: todayMYT(now()), leftOn: null,
        displayOrder: Math.max(0, ...db.occupants.map((o) => o.displayOrder)) + 1, mustChangePassword: true,
      });
      db.passwords.set(id, hashPassword(password));
      audit(db, viewer.id, "occupant.created", "occupants", id, null, { username, full_name: fullName, phone, is_admin: isAdmin });
      return { id, tempPassword: password };
    },
    async resetPassword(occupantId) {
      const viewer = await requireAdmin();
      const o = occupantRow(occupantId);
      const password = tempPassword();
      db.passwords.set(o.id, hashPassword(password));
      o.mustChangePassword = true;
      dropSessions(o.id);
      audit(db, viewer.id, "occupant.password_reset", "occupants", o.id, null, null);
      return { tempPassword: password };
    },
    async updateOccupant(id, input) {
      const viewer = await requireAdmin();
      const o = occupantRow(id);
      if (input.leftOn && input.leftOn < input.joinedOn) throw new DataError("SETARA_INVALID_DATE");
      const snake = (x: typeof input) => ({ full_name: x.fullName, phone: x.phone, joined_on: x.joinedOn, left_on: x.leftOn });
      const old = snake(o);
      Object.assign(o, input);
      audit(db, viewer.id, "occupant.updated", "occupants", id, old, snake(input));
    },
    async setOccupantAdmin(id, isAdmin) {
      const viewer = await requireAdmin();
      const o = occupantRow(id);
      if (o.isAdmin === isAdmin) return;
      if (!isAdmin) {
        if (o.isActive && !activeAdmins().some((a) => a.id !== id)) throw new DataError("SETARA_LAST_ADMIN");
        if (db.recipient.occupantId === id) throw new DataError("SETARA_IS_RECIPIENT");
      }
      o.isAdmin = isAdmin;
      audit(db, viewer.id, isAdmin ? "occupant.admin_granted" : "occupant.admin_revoked", "occupants", id, { is_admin: !isAdmin }, { is_admin: isAdmin });
    },
    async setOccupantActive(id, isActive) {
      const viewer = await requireAdmin();
      const o = occupantRow(id);
      if (o.isActive === isActive) return;
      if (!isActive) {
        if (id === viewer.id) throw new DataError("SETARA_SELF_DEACTIVATE");
        if (db.recipient.occupantId === id) throw new DataError("SETARA_IS_RECIPIENT");
      }
      o.isActive = isActive;
      if (!isActive) dropSessions(id);
      audit(db, viewer.id, isActive ? "occupant.reactivated" : "occupant.deactivated", "occupants", id, { is_active: !isActive }, { is_active: isActive });
    },
  };
}

