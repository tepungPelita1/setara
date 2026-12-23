// Turns audit rows into plain Malay. Action names and value keys are the ones written by
// private.audit (supabase/migrations); the demo driver uses the same names. Anything not
// listed here still renders, with a generic title and its raw values formatted by key.
import type { AuditEntry, Bill, Category, Occupant, PaymentRecord } from "@/lib/data/types";
import { ERROR_MESSAGES, type ErrorCode } from "@/lib/data/errors";
import { longDate, monthLabel } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { shortNames } from "@/lib/occupants";

export type AuditChange = { label: string; from: string | null; to: string };
export type AuditText = {
  title: string;
  /** What it was done to: "Ali · Sewa Rumah · November 2026 · RM150.00". */
  subject: string | null;
  actor: string;
  changes: AuditChange[];
  reason: string | null;
};
export type AuditLookup = { occupants: Occupant[]; categories: Category[]; bills: Bill[]; payments: PaymentRecord[] };
type Values = NonNullable<AuditEntry["oldValue"]>;

const LABELS: Record<string, string> = {
  total_sen: "Jumlah bil", due_date: "Tarikh akhir", billed_on: "Tarikh bil", statement_path: "Penyata",
  billing_day: "Hari bil keluar", due_day: "Hari tarikh akhir", default_amount_sen: "Jumlah bulanan",
  occupant_id: "Ketua rumah", account_name: "Nama akaun", bank_name: "Bank", account_number: "No. akaun", qr_path: "QR DuitNow",
  username: "Username", full_name: "Nama", phone: "No. telefon", joined_on: "Tarikh masuk", left_on: "Tarikh keluar",
  is_admin: "Admin", is_active: "Akaun aktif", amount_sen: "Jumlah", billing_month: "Bulan", category_code: "Kategori",
  method: "Cara", error: "Ralat",
};

/** `show`: which values add something the title and subject don't already say. */
const ACTIONS: Record<string, { title: string | ((old: Values) => string); show: string[] }> = {
  "bill.created": { title: "Bil dicipta", show: ["total_sen", "due_date"] },
  "bill.amount_set": { title: (old) => (old.total_sen == null ? "Jumlah bil diisi" : "Jumlah bil ditukar"), show: ["total_sen", "due_date"] },
  "bill.statement_set": { title: (old) => (old.statement_path == null ? "Penyata bil dimuat naik" : "Penyata bil diganti"), show: [] },
  "bill.due_date_set": { title: "Tarikh akhir bil ditukar", show: ["due_date"] },
  "category.updated": { title: "Tetapan bil ditukar", show: ["default_amount_sen", "billing_day", "due_day"] },
  "recipient.updated": {
    title: (old) => (old.occupant_id == null ? "Penerima bayaran ditetapkan" : "Penerima bayaran ditukar"),
    show: ["occupant_id", "account_name", "bank_name", "account_number", "qr_path"],
  },
  "payment.submitted": { title: "Bayaran dihantar", show: [] },
  "payment.recorded": { title: "Bayaran direkod oleh admin", show: [] },
  "payment.reset": { title: "Bayaran diset semula", show: [] },
  "occupant.created": { title: "Penghuni ditambah", show: ["username", "phone", "is_admin"] },
  "occupant.updated": { title: "Butiran penghuni ditukar", show: ["full_name", "phone", "joined_on", "left_on"] },
  "occupant.password_reset": { title: "Password diset semula oleh admin", show: [] },
  "occupant.password_changed": { title: "Password ditukar", show: [] },
  "occupant.admin_granted": { title: "Hak admin diberi", show: [] },
  "occupant.admin_revoked": { title: "Hak admin ditarik", show: [] },
  "occupant.deactivated": { title: "Akaun dinyahaktifkan", show: [] },
  "occupant.reactivated": { title: "Akaun diaktifkan semula", show: [] },
  "job.bill_failed": { title: "Bil gagal dicipta", show: [] },
};

export function createAuditDescriber({ occupants, categories, bills, payments }: AuditLookup) {
  const short = shortNames(occupants);
  const categoryName = (code: unknown) => categories.find((c) => c.code === code)?.name ?? String(code);
  const personName = (id: unknown) => short[String(id)] ?? "Penghuni tidak dikenali";

  function format(key: string, value: unknown): string {
    if (value === null || value === undefined || value === "") return key === "total_sen" ? "Belum diisi" : "Tiada";
    if (typeof value === "boolean") return value ? "Ya" : "Tidak";
    if (key.endsWith("_sen") && typeof value === "number") return formatRM(value);
    if (key.endsWith("_path")) return "Fail dimuat naik";
    if (key === "occupant_id") return personName(value);
    if (key === "category_code") return categoryName(value);
    if (key === "method") return value === "admin_recorded" ? "Direkod oleh admin" : "Dihantar sendiri";
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return key === "billing_month" ? monthLabel(value) : longDate(value);
    return typeof value === "object" ? JSON.stringify(value) : String(value);
  }

  function subject(entry: AuditEntry, values: Values): string | null {
    const parts: (string | null | undefined)[] = [];
    if (entry.entity === "occupants") {
      parts.push(occupants.find((o) => o.id === entry.entityId)?.fullName ?? (values.full_name as string | undefined));
    } else if (entry.entity === "bills") {
      const bill = bills.find((b) => b.id === entry.entityId);
      const code = values.category_code ?? bill?.categoryCode;
      const month = values.billing_month ?? bill?.billingMonth;
      parts.push(code ? categoryName(code) : null, month ? monthLabel(String(month)) : null);
    } else if (entry.entity === "payments") {
      const payment = payments.find((p) => p.id === entry.entityId);
      if (payment) parts.push(personName(payment.occupantId), categoryName(payment.categoryCode), monthLabel(payment.billingMonth));
      if (typeof values.amount_sen === "number") parts.push(formatRM(values.amount_sen));
    } else if (entry.entity === "bill_categories") {
      parts.push(categoryName(entry.entityId), values.billing_month ? monthLabel(String(values.billing_month)) : null);
    }
    return parts.filter(Boolean).join(" · ") || null;
  }

  function changes(entry: AuditEntry, show: string[] | undefined): AuditChange[] {
    const { oldValue: before, newValue: after } = entry;
    const keys = show ?? [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])];
    return keys.flatMap((key) => {
      const [from, to] = [before?.[key] ?? null, after?.[key] ?? null];
      if (JSON.stringify(from) === JSON.stringify(to) && (before || to === null)) return [];
      const label = LABELS[key] ?? key;
      if (key === "qr_path" && from) return [{ label, from: null, to: "Diganti" }];
      return [{ label, from: before ? format(key, from) : null, to: format(key, to) }];
    });
  }

  return function describe(entry: AuditEntry): AuditText {
    const known = Object.hasOwn(ACTIONS, entry.action) ? ACTIONS[entry.action] : undefined;
    const title = known?.title ?? `Tindakan lain (${entry.action})`;
    return {
      title: typeof title === "string" ? title : title(entry.oldValue ?? {}),
      subject: subject(entry, { ...entry.oldValue, ...entry.newValue }),
      actor: entry.actorId ? personName(entry.actorId) : "Sistem",
      changes: changes(entry, known?.show),
      reason: entry.reason && Object.hasOwn(ERROR_MESSAGES, entry.reason) ? ERROR_MESSAGES[entry.reason as ErrorCode] : entry.reason,
    };
  };
}
