// PROTOTYPE ONLY: in-memory dummy data for /prototaip. Throwaway; not the real data layer.

export type Status = "paid" | "unpaid" | "overdue" | "pending";

export const TODAY = "2026-11-15"; // fixed "today" so the statuses below stay meaningful

export type Occupant = {
  id: string;
  name: string; // short display name
  fullName: string;
  username: string;
  phone: string | null;
  isAdmin: boolean;
  isActive: boolean;
  color: string; // DESIGN.md colors.occupant, by join order
  joinedOn: string;
};

export type Category = {
  code: string;
  name: string;
  short: string;
  kind: "fixed" | "variable";
  billingDay: number;
  dueDay: number;
  defaultSen: number | null;
};

export type Bill = {
  id: string;
  code: string;
  month: string; // YYYY-MM
  totalSen: number | null; // null = Menunggu jumlah
  billedOn: string;
  dueDate: string;
  statement: string | null;
  occupantCount: number;
};

export type Payment = {
  id: string;
  billId: string;
  occupantId: string;
  at: string; // YYYY-MM-DD
  time: string;
  receipt: string | null;
  recordedBy: string | null; // admin id when recorded on behalf
  reason: string | null;
  voided: { reason: string; by: string; at: string } | null;
};

export type Notice = {
  id: string;
  kind: "new_bill" | "deadline_soon" | "overdue" | "payment_submitted" | "payment_reset" | "payment_recorded" | "bill_needs_amount";
  title: string;
  body: string;
  at: string;
  read: boolean;
  adminOnly?: boolean;
};

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  reason: string | null;
};

export const ME_ID = "amin";

export const OCCUPANTS: Occupant[] = [
  { id: "ali", name: "Ali", fullName: "Ali bin Kassim", username: "ali", phone: "012-345 6789", isAdmin: false, isActive: true, color: "#2f6fd6", joinedOn: "2025-01-01" },
  { id: "abu", name: "Abu", fullName: "Abu Bakar bin Salleh", username: "abu", phone: null, isAdmin: false, isActive: true, color: "#b4532a", joinedOn: "2025-01-01" },
  { id: "siti", name: "Siti", fullName: "Siti Aminah binti Yusof", username: "siti", phone: "013-222 1100", isAdmin: false, isActive: true, color: "#7a4cc2", joinedOn: "2025-02-01" },
  { id: "amin", name: "Amin", fullName: "Amin bin Hassan", username: "amin", phone: "019-876 5432", isAdmin: true, isActive: true, color: "#0f7a52", joinedOn: "2025-01-01" },
  { id: "farah", name: "Farah", fullName: "Farah Nadia binti Rahman", username: "farah", phone: null, isAdmin: false, isActive: true, color: "#c2417a", joinedOn: "2025-03-01" },
  { id: "hakim", name: "Hakim", fullName: "Hakim bin Zulkifli", username: "hakim", phone: "011-5555 1234", isAdmin: true, isActive: true, color: "#5b6b2a", joinedOn: "2025-03-01" },
  { id: "meiling", name: "Mei Ling", fullName: "Tan Mei Ling", username: "meiling", phone: null, isAdmin: false, isActive: true, color: "#1f7f8f", joinedOn: "2025-06-01" },
  { id: "raj", name: "Raj", fullName: "Rajesh a/l Kumar", username: "raj", phone: "016-777 8899", isAdmin: false, isActive: true, color: "#8a5a12", joinedOn: "2025-08-01" },
];

export const CATEGORIES: Category[] = [
  { code: "sewa", name: "Sewa Rumah", short: "Sewa", kind: "fixed", billingDay: 1, dueDay: 7, defaultSen: 120000 },
  { code: "wifi", name: "WiFi", short: "WiFi", kind: "fixed", billingDay: 1, dueDay: 15, defaultSen: 12000 },
  { code: "air", name: "Air", short: "Air", kind: "variable", billingDay: 10, dueDay: 20, defaultSen: null },
  { code: "elektrik", name: "Elektrik", short: "Elek", kind: "variable", billingDay: 10, dueDay: 20, defaultSen: null },
];

export const MONTHS = ["2026-11", "2026-10", "2026-09"];

function bill(code: string, month: string, totalSen: number | null, billedDay: number, dueDay: number, statement: string | null = null): Bill {
  const d = (n: number) => `${month}-${String(n).padStart(2, "0")}`;
  return { id: `${code}-${month}`, code, month, totalSen, billedOn: d(billedDay), dueDate: d(dueDay), statement, occupantCount: 8 };
}

export const BILLS: Bill[] = [
  bill("sewa", "2026-11", 120000, 1, 7),
  bill("wifi", "2026-11", 12000, 1, 15),
  bill("air", "2026-11", null, 10, 20),
  bill("elektrik", "2026-11", 24005, 10, 20, "tnb-nov-2026.pdf"),
  bill("sewa", "2026-10", 120000, 1, 7),
  bill("wifi", "2026-10", 12000, 1, 15),
  bill("air", "2026-10", 7800, 10, 22, "air-okt-2026.pdf"),
  bill("elektrik", "2026-10", 21240, 10, 22, "tnb-okt-2026.pdf"),
  bill("sewa", "2026-09", 120000, 1, 7),
  bill("wifi", "2026-09", 12000, 1, 15),
  bill("air", "2026-09", 8210, 10, 20, "air-sep-2026.pdf"),
  bill("elektrik", "2026-09", 19830, 10, 20, "tnb-sep-2026.pdf"),
];

// [occupant, sewa day, wifi day, air day, elektrik day]; null = not paid
type Row = [string, number | null, number | null, number | null, number | null];
const NOV: Row[] = [
  ["ali", 3, 4, null, 11],
  ["abu", 2, 9, null, null],
  ["siti", 1, 1, null, 12],
  ["amin", null, 10, null, null],
  ["farah", 6, null, null, null],
  ["hakim", 5, null, null, null],
  ["meiling", 7, 8, null, 12],
  ["raj", 9, 13, null, null],
];
const OCT: Row[] = [
  ["ali", 2, 5, 15, 15],
  ["abu", 3, 10, 18, 18],
  ["siti", 1, 1, 12, 12],
  ["amin", 4, 12, 20, 20],
  ["farah", 6, 14, 21, 21],
  ["hakim", 9, 16, 24, 24],
  ["meiling", 5, 7, 14, 14],
  ["raj", 7, 15, 22, 22],
];
const SEP: Row[] = [
  ["ali", 1, 3, 14, 14],
  ["abu", 4, 11, 19, 19],
  ["siti", 2, 2, 12, 12],
  ["amin", 3, 9, 16, 16],
  ["farah", 7, 15, 20, 20],
  ["hakim", 6, 13, 18, 18],
  ["meiling", 5, 6, 15, 15],
  ["raj", 10, 15, 25, 25],
];

const CODES = ["sewa", "wifi", "air", "elektrik"];
function paymentsFor(month: string, rows: Row[]): Payment[] {
  const out: Payment[] = [];
  for (const [occ, ...days] of rows) {
    days.forEach((day, i) => {
      if (day == null) return;
      const code = CODES[i];
      out.push({
        id: `p-${code}-${month}-${occ}`,
        billId: `${code}-${month}`,
        occupantId: occ,
        at: `${month}-${String(day).padStart(2, "0")}`,
        time: `${String(8 + ((day * 7) % 13)).padStart(2, "0")}:${String((day * 13) % 60).padStart(2, "0")}`,
        receipt: `resit-${code}-${occ}.jpg`,
        recordedBy: null,
        reason: null,
        voided: null,
      });
    });
  }
  return out;
}

export const PAYMENTS: Payment[] = [
  ...paymentsFor("2026-11", NOV),
  ...paymentsFor("2026-10", OCT),
  ...paymentsFor("2026-09", SEP),
  // Abu's first October rent receipt was the wrong file; an admin reset it, then he resubmitted.
  {
    id: "p-sewa-2026-10-abu-void", billId: "sewa-2026-10", occupantId: "abu", at: "2026-10-02", time: "21:14",
    receipt: "resit-salah.jpg", recordedBy: null, reason: null,
    voided: { reason: "Resit bukan untuk sewa bulan ini", by: "amin", at: "2026-10-03" },
  },
].map((p) =>
  // Hakim paid October WiFi in cash; recorded on his behalf.
  p.id === "p-wifi-2026-10-hakim" ? { ...p, receipt: null, recordedBy: "amin", reason: "Bayar tunai kepada Amin" } : p,
);

export const RECIPIENT = {
  occupantId: "amin",
  accountName: "AMIN BIN HASSAN",
  bank: "Maybank",
  accountNumber: "1122 3344 5566",
};

export const NOTICES: Notice[] = [
  { id: "n1", kind: "overdue", title: "Sewa Rumah lewat", body: "Tarikh akhir 7 Nov dah lepas. Jumlah anda RM150.00.", at: "2026-11-08", read: false },
  { id: "n2", kind: "new_bill", title: "Bil baharu: Elektrik", body: "Bahagian anda RM30.10, tarikh akhir 20 Nov.", at: "2026-11-12", read: false },
  { id: "n3", kind: "bill_needs_amount", title: "Air perlu jumlah", body: "Bil Air November menunggu jumlah daripada admin.", at: "2026-11-10", read: false, adminOnly: true },
  { id: "n4", kind: "payment_submitted", title: "Bayaran WiFi dihantar", body: "RM15.00 untuk WiFi November. Status: Dibayar.", at: "2026-11-10", read: true },
  { id: "n5", kind: "new_bill", title: "Bil baharu: Sewa Rumah", body: "Bahagian anda RM150.00, tarikh akhir 7 Nov.", at: "2026-11-01", read: true },
  { id: "n6", kind: "new_bill", title: "Bil baharu: WiFi", body: "Bahagian anda RM15.00, tarikh akhir 15 Nov.", at: "2026-11-01", read: true },
];

export const AUDIT: AuditEntry[] = [
  { id: "a1", at: "2026-11-12 09:02", actor: "amin", action: "Jumlah bil diisi", detail: "Elektrik Nov 2026: RM240.05, tarikh akhir 20 Nov", reason: null },
  { id: "a2", at: "2026-11-10 00:05", actor: "sistem", action: "Bil dicipta", detail: "Air Nov 2026 (menunggu jumlah)", reason: null },
  { id: "a3", at: "2026-11-10 00:05", actor: "sistem", action: "Bil dicipta", detail: "Elektrik Nov 2026 (menunggu jumlah)", reason: null },
  { id: "a4", at: "2026-11-01 00:05", actor: "sistem", action: "Bil dicipta", detail: "Sewa Rumah Nov 2026: RM1,200.00", reason: null },
  { id: "a5", at: "2026-11-01 00:05", actor: "sistem", action: "Bil dicipta", detail: "WiFi Nov 2026: RM120.00", reason: null },
  { id: "a6", at: "2026-10-16 20:40", actor: "amin", action: "Bayaran direkod bagi pihak", detail: "Hakim · WiFi Okt 2026 · RM15.00", reason: "Bayar tunai kepada Amin" },
  { id: "a7", at: "2026-10-03 08:15", actor: "amin", action: "Bayaran diset semula", detail: "Abu · Sewa Rumah Okt 2026", reason: "Resit bukan untuk sewa bulan ini" },
  { id: "a8", at: "2026-09-20 11:30", actor: "amin", action: "Penghuni ditambah", detail: "Raj (raj)", reason: null },
  { id: "a9", at: "2026-09-02 10:00", actor: "amin", action: "Hak admin diberi", detail: "Hakim", reason: null },
];

// ---------------------------------------------------------------------------
// Derivations (the real app gets these from the obligation_status view)
// ---------------------------------------------------------------------------

export function shareSen(totalSen: number, n: number) {
  return Math.ceil(totalSen / (n * 10)) * 10;
}

export function activePayment(payments: Payment[], billId: string, occupantId: string) {
  return payments.find((p) => p.billId === billId && p.occupantId === occupantId && !p.voided) ?? null;
}

export function statusOf(bill: Bill, payment: Payment | null): { status: Status; late: boolean } {
  if (payment) return { status: "paid", late: payment.at > bill.dueDate };
  if (bill.totalSen == null) return { status: "pending", late: false };
  return { status: TODAY > bill.dueDate ? "overdue" : "unpaid", late: false };
}

const MS = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
const ML = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];

export function rm(sen: number) {
  return "RM" + (sen / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function shortDate(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MS[m - 1]}`;
}
export function monthLabel(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return `${ML[m - 1]} ${y}`;
}
export function monthShort(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return `${MS[m - 1]} ${y}`;
}
function dayDiff(a: string, b: string) {
  return Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
}
export function relativeDeadline(due: string) {
  const d = dayDiff(due, TODAY);
  if (d > 0) return `${d} hari lagi`;
  if (d === 0) return "Tamat hari ini";
  return `Lewat ${-d} hari`;
}
/** "Tamat 20 Nov · 5 hari lagi", "Tamat hari ini (15 Nov)", "Lewat 8 hari (tamat 7 Nov)" */
export function dueText(due: string) {
  const d = dayDiff(due, TODAY);
  if (d > 0) return `Tamat ${shortDate(due)} · ${d} hari lagi`;
  if (d === 0) return `Tamat hari ini (${shortDate(due)})`;
  return `Lewat ${-d} hari (tamat ${shortDate(due)})`;
}
export function initials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}
