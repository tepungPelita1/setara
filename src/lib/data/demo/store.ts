import "server-only";
// In-memory database for the demo driver. State lives on globalThis so it survives hot
// reloads; restarting the server resets it.
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { addDays, addMonths, billDates, deadlineAt, monthStart, todayMYT } from "@/lib/dates";
import { allocateShare, formatRM } from "@/lib/money";
import { DataError } from "../errors";
import type {
  AppNotification, AuditEntry, BillingMonth, Bucket, Category, CategoryCode, Occupant,
  PaymentMethod, Recipient,
} from "../types";

type BillRow = {
  id: string; categoryCode: CategoryCode; billingMonth: string; billedOn: string; dueDate: string;
  totalSen: number | null; shareSen: number | null; occupantCount: number | null;
  statementPath: string | null; lockedAt: string | null;
};
type ObligationRow = { id: string; billId: string; occupantId: string; amountSen: number };
type PaymentRow = {
  id: string; obligationId: string; amountSen: number; method: PaymentMethod; submittedBy: string;
  submittedAt: string; voidedAt: string | null; voidedBy: string | null;
  receiptPath: string | null; note: string | null; voidReason: string | null;
};
type NotificationRow = AppNotification & { occupantId: string };
/** `sample`: a seeded placeholder, drawn as SVG when it is opened. */
export type StoredFile = { type: string; bytes: Uint8Array } | { sample: string };

export type DemoDb = {
  occupants: Occupant[];
  passwords: Map<string, string>;
  /** session token -> occupant id */
  sessions: Map<string, string>;
  categories: Category[];
  bills: BillRow[];
  obligations: ObligationRow[];
  payments: PaymentRow[];
  recipient: Recipient;
  notifications: NotificationRow[];
  audit: AuditEntry[];
  files: Map<string, StoredFile>;
  lastJobOn: string | null;
};

export const DEMO_PASSWORD = "password123"; // same public password as supabase/seed.sql

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 32).toString("hex")}`;
}
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(scryptSync(password, Buffer.from(salt, "hex"), 32), Buffer.from(hash, "hex"));
}

export const fileKey = (bucket: Bucket, path: string) => `${bucket}/${path}`;

// --- shared write helpers (same behaviour as the private.* SQL helpers) ------

export function audit(
  db: DemoDb, actorId: string | null, action: string, entity: string, entityId: string,
  oldValue: AuditEntry["oldValue"], newValue: AuditEntry["newValue"], reason: string | null = null, at = new Date().toISOString(),
) {
  db.audit.push({ id: db.audit.length + 1, at, actorId, action, entity, entityId, oldValue, newValue, reason });
}

const ONCE_PER_BILL = new Set(["new_bill", "bill_needs_amount", "deadline_soon", "overdue"]);

export function notify(
  db: DemoDb, occupantId: string, kind: AppNotification["kind"], billId: string | null, paymentId: string | null,
  payload: AppNotification["payload"], at = new Date().toISOString(),
) {
  if (ONCE_PER_BILL.has(kind) && db.notifications.some((n) => n.occupantId === occupantId && n.kind === kind && n.billId === billId)) return;
  db.notifications.push({ id: randomUUID(), occupantId, kind, billId, paymentId, payload, readAt: null, createdAt: at });
}

export const activePayment = (db: DemoDb, obligationId: string) =>
  db.payments.find((p) => p.obligationId === obligationId && !p.voidedAt) ?? null;

export function categoryOf(db: DemoDb, code: CategoryCode): Category {
  const c = db.categories.find((x) => x.code === code);
  if (!c) throw new DataError("SETARA_NOT_FOUND");
  return c;
}

/** Splits an amount over the active occupants, replacing the bill's obligations. */
export function createObligations(db: DemoDb, bill: BillRow, totalSen: number, at?: string) {
  if (bill.lockedAt) throw new DataError("SETARA_BILL_LOCKED");
  const active = db.occupants.filter((o) => o.isActive).sort((a, b) => a.displayOrder - b.displayOrder);
  if (active.length === 0) throw new DataError("SETARA_NO_OCCUPANTS");
  const shareSen = allocateShare(totalSen, active.length);
  db.obligations = db.obligations.filter((o) => o.billId !== bill.id);
  db.notifications = db.notifications.filter((n) => !(n.billId === bill.id && n.kind === "new_bill"));
  Object.assign(bill, { totalSen, shareSen, occupantCount: active.length });
  for (const o of active) {
    db.obligations.push({ id: randomUUID(), billId: bill.id, occupantId: o.id, amountSen: shareSen });
    notify(db, o.id, "new_bill", bill.id, null, {
      category_code: bill.categoryCode, category_name: categoryOf(db, bill.categoryCode).name,
      amount_sen: shareSen, due_date: bill.dueDate, billing_month: bill.billingMonth,
    }, at);
  }
}

/** Creates the bill for a category and month, or returns the existing one. */
export function generateBill(db: DemoDb, code: CategoryCode, month: BillingMonth, actorId: string | null, at?: string): BillRow {
  const existing = db.bills.find((b) => b.categoryCode === code && b.billingMonth === month);
  if (existing) return existing;
  const cat = categoryOf(db, code);
  const bill: BillRow = {
    id: randomUUID(), categoryCode: code, billingMonth: month, ...billDates(cat.billingDay, cat.dueDay, month),
    totalSen: null, shareSen: null, occupantCount: null, statementPath: null, lockedAt: null,
  };
  if (cat.kind === "fixed") {
    createObligations(db, bill, cat.defaultAmountSen!, at);
  } else {
    for (const o of db.occupants.filter((x) => x.isActive && x.isAdmin)) {
      notify(db, o.id, "bill_needs_amount", bill.id, null, { category_code: code, category_name: cat.name, billing_month: month }, at);
    }
  }
  db.bills.push(bill);
  audit(db, actorId, "bill.created", "bills", bill.id, null, {
    category_code: code, billing_month: month, billed_on: bill.billedOn, due_date: bill.dueDate, total_sen: cat.defaultAmountSen,
  }, null, at);
  return bill;
}

/** Same three steps as private.run_daily_jobs. */
export function runDailyJobs(db: DemoDb, today: string) {
  const month = monthStart(today);
  for (const c of db.categories) {
    if (billDates(c.billingDay, c.dueDay, month).billedOn <= today) generateBill(db, c.code, month, null);
  }
  for (const o of db.obligations) {
    if (activePayment(db, o.id)) continue;
    const bill = db.bills.find((b) => b.id === o.billId)!;
    if (!db.occupants.find((x) => x.id === o.occupantId)?.isActive) continue;
    const kind = bill.dueDate < today ? "overdue" : bill.dueDate <= addDays(today, 3) ? "deadline_soon" : null;
    if (!kind) continue;
    notify(db, o.occupantId, kind, bill.id, null, {
      category_code: bill.categoryCode, category_name: categoryOf(db, bill.categoryCode).name,
      amount_sen: o.amountSen, due_date: bill.dueDate, billing_month: bill.billingMonth,
    });
  }
}

export function insertPayment(
  db: DemoDb, obligationId: string,
  input: { method: PaymentMethod; actorId: string; receiptPath: string | null; note: string | null; at?: string },
): PaymentRow {
  const ob = db.obligations.find((o) => o.id === obligationId);
  if (!ob) throw new DataError("SETARA_NOT_FOUND");
  if (activePayment(db, obligationId)) throw new DataError("SETARA_ALREADY_PAID");
  const at = input.at ?? new Date().toISOString();
  const row: PaymentRow = {
    id: randomUUID(), obligationId, amountSen: ob.amountSen, method: input.method, submittedBy: input.actorId,
    submittedAt: at, voidedAt: null, voidedBy: null, receiptPath: input.receiptPath, note: input.note, voidReason: null,
  };
  db.payments.push(row);
  const bill = db.bills.find((b) => b.id === ob.billId)!;
  bill.lockedAt ??= at;
  return row;
}

// --- seed ---------------------------------------------------------------------

const PEOPLE: [username: string, fullName: string, phone: string | null, isAdmin: boolean][] = [
  ["ali", "Ali bin Kassim", "012-345 6789", false],
  ["abu", "Abu Bakar bin Salleh", null, false],
  ["siti", "Siti Aminah binti Yusof", "013-222 1100", false],
  ["amin", "Amin bin Hassan", "019-876 5432", true],
  ["farah", "Farah Nadia binti Rahman", null, false],
  ["hakim", "Hakim bin Zulkifli", "011-5555 1234", true],
  ["meiling", "Tan Mei Ling", null, false],
  ["raj", "Rajesh a/l Kumar", "016-777 8899", false],
];

/** 09:00-20:59 MYT on a given day, varied but deterministic. */
const instantOn = (day: string, n: number) =>
  new Date(Date.parse(`${day}T09:00:00+08:00`) + ((n * 97) % 720) * 60_000).toISOString();

export function seedDemoDb(today = todayMYT()): DemoDb {
  const thisMonth = monthStart(today);
  const password = hashPassword(DEMO_PASSWORD);
  const occupants: Occupant[] = PEOPLE.map(([username, fullName, phone, isAdmin], i) => ({
    id: randomUUID(), username, fullName, phone, isAdmin, isActive: true,
    joinedOn: addMonths(thisMonth, -14 + i), leftOn: null, displayOrder: i + 1,
    // Raj has never signed in, so the forced password change can be tried.
    mustChangePassword: username === "raj",
  }));
  const id = (username: string) => occupants.find((o) => o.username === username)!.id;
  const db: DemoDb = {
    occupants,
    passwords: new Map(occupants.map((o) => [o.id, password])),
    sessions: new Map(),
    categories: [
      { code: "sewa", name: "Sewa Rumah", kind: "fixed", billingDay: 1, dueDay: 7, defaultAmountSen: 120000, sortOrder: 1 },
      { code: "wifi", name: "WiFi", kind: "fixed", billingDay: 1, dueDay: 15, defaultAmountSen: 12000, sortOrder: 2 },
      { code: "air", name: "Air", kind: "variable", billingDay: 10, dueDay: 20, defaultAmountSen: null, sortOrder: 3 },
      { code: "elektrik", name: "Elektrik", kind: "variable", billingDay: 10, dueDay: 20, defaultAmountSen: null, sortOrder: 4 },
    ],
    bills: [], obligations: [], payments: [], notifications: [], audit: [], files: new Map(),
    recipient: {
      occupantId: id("amin"), qrPath: "recipient/qr-contoh.svg",
      accountName: "AMIN BIN HASSAN", bankName: "Maybank", accountNumber: "1122 3344 5566",
    },
    lastJobOn: null,
  };
  const sample = (bucket: Bucket, path: string, label: string) => {
    db.files.set(fileKey(bucket, path), { sample: label });
    return path;
  };
  sample("house-assets", db.recipient.qrPath!, "QR DuitNow contoh");

  const amounts: Record<string, number[]> = { air: [8210, 7800], elektrik: [19830, 21240] };
  const pay = (bill: BillRow, occupantId: string, day: string, n: number, cash = false) => {
    const ob = db.obligations.find((o) => o.billId === bill.id && o.occupantId === occupantId)!;
    const at = instantOn(day, n);
    const actorId = cash ? id("amin") : occupantId;
    const receiptPath = cash
      ? null
      : sample("receipts", `${occupantId}/contoh-${bill.categoryCode}-${n}-${bill.billingMonth}.svg`, `Resit contoh · ${formatRM(ob.amountSen)}`);
    const note = cash ? "Bayar tunai kepada Amin" : null;
    const row = insertPayment(db, ob.id, { method: cash ? "admin_recorded" : "self_reported", actorId, receiptPath, note, at });
    audit(db, actorId, cash ? "payment.recorded" : "payment.submitted", "payments", row.id, null,
      { obligation_id: ob.id, amount_sen: ob.amountSen, method: row.method }, note, at);
    return row;
  };

  // Two complete past months.
  [-2, -1].forEach((offset, mi) => {
    const month = addMonths(thisMonth, offset);
    db.categories.forEach((c, ci) => {
      const { billedOn, dueDate } = billDates(c.billingDay, c.dueDay, month);
      const bill = generateBill(db, c.code, month, null, instantOn(billedOn, 0));
      if (c.kind === "variable") {
        createObligations(db, bill, amounts[c.code][mi], instantOn(addDays(billedOn, 1), ci));
        bill.statementPath = sample("bill-statements", `${bill.id}/penyata-contoh.svg`, `Penyata ${c.name} contoh`);
        audit(db, id("amin"), "bill.amount_set", "bills", bill.id, { total_sen: null, due_date: dueDate },
          { total_sen: amounts[c.code][mi], due_date: dueDate }, null, instantOn(addDays(billedOn, 1), ci));
      }
      occupants.forEach((o, oi) => {
        const lateBy = oi === 7 && ci === 0 ? 3 : oi === 5 && mi === 1 && ci === 1 ? 1 : 0;
        const span = Math.max(1, Math.round((Date.parse(dueDate) - Date.parse(billedOn)) / 86_400_000) - 1);
        const day = lateBy ? addDays(dueDate, lateBy) : addDays(billedOn, 1 + ((oi * 3 + ci) % span));
        // Abu's first rent receipt last month was the wrong file: reset, then resubmitted.
        if (mi === 1 && ci === 0 && o.username === "abu") {
          const wrong = pay(bill, o.id, addDays(billedOn, 1), 11);
          const at = instantOn(addDays(billedOn, 2), 5);
          Object.assign(wrong, { voidedAt: at, voidedBy: id("amin"), voidReason: "Resit bukan untuk sewa bulan ini" });
          audit(db, id("amin"), "payment.reset", "payments", wrong.id, null, { obligation_id: wrong.obligationId, amount_sen: wrong.amountSen, method: wrong.method }, wrong.voidReason, at);
          pay(bill, o.id, addDays(billedOn, 3), 23);
        } else {
          pay(bill, o.id, day, oi * 7 + ci * 3, o.username === "hakim" && mi === 1 && ci === 1);
        }
      });
    });
  });

  // This month so far: some people have paid, electricity has its amount, water is waiting.
  // The daily job comes last, or people who have paid would be told they are late.
  for (const c of db.categories) {
    const { billedOn } = billDates(c.billingDay, c.dueDay, thisMonth);
    if (billedOn <= today) generateBill(db, c.code, thisMonth, null, new Date(`${billedOn}T00:05:00+08:00`).toISOString());
  }
  const billFor = (code: CategoryCode) => db.bills.find((b) => b.categoryCode === code && b.billingMonth === thisMonth);
  const elektrik = billFor("elektrik");
  if (elektrik && elektrik.billedOn < today) {
    createObligations(db, elektrik, 24005, instantOn(addDays(elektrik.billedOn, 1), 4));
    elektrik.statementPath = sample("bill-statements", `${elektrik.id}/penyata-contoh.svg`, "Penyata Elektrik contoh");
    audit(db, id("amin"), "bill.amount_set", "bills", elektrik.id, { total_sen: null, due_date: elektrik.dueDate },
      { total_sen: 24005, due_date: elektrik.dueDate }, null, instantOn(addDays(elektrik.billedOn, 1), 4));
  }
  const paidNow: Record<string, [string, number][]> = {
    sewa: [["ali", 2], ["abu", 1], ["siti", 0], ["farah", 5], ["hakim", 4], ["meiling", 6], ["raj", 8]],
    wifi: [["ali", 3], ["abu", 8], ["siti", 0], ["amin", 9], ["meiling", 7]],
    elektrik: [["ali", 1], ["siti", 2], ["meiling", 2]],
  };
  for (const [code, rows] of Object.entries(paidNow)) {
    const bill = billFor(code as CategoryCode);
    if (!bill?.totalSen) continue;
    rows.forEach(([username, after], n) => {
      const day = addDays(bill.billedOn, after);
      if (day < today) pay(bill, id(username), day, n * 5 + 2);
    });
  }
  runDailyJobs(db, today);
  db.lastJobOn = today;

  db.audit.sort((a, b) => a.at.localeCompare(b.at)).forEach((a, i) => { a.id = i + 1; });
  // Anything older than this month has been read.
  for (const n of db.notifications) if (n.createdAt < new Date(deadlineAt(thisMonth)).toISOString()) n.readAt = n.createdAt;
  return db;
}

const holder = globalThis as typeof globalThis & { __setaraDemoDb?: DemoDb };

export function demoDb(): DemoDb {
  const db = (holder.__setaraDemoDb ??= seedDemoDb());
  const today = todayMYT();
  if (db.lastJobOn !== today) {
    runDailyJobs(db, today);
    db.lastJobOn = today;
  }
  return db;
}
