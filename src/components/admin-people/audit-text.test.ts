import { describe, expect, it } from "vitest";
import type { AuditEntry, Bill, Category, Occupant, PaymentRecord } from "@/lib/data/types";
import { createAuditDescriber } from "./audit-text";

const occupants = [
  { id: "o1", fullName: "Amin bin Hassan" }, { id: "o2", fullName: "Ali bin Kassim" },
] as Occupant[];
const describeEntry = createAuditDescriber({
  occupants,
  categories: [{ code: "sewa", name: "Sewa Rumah" }, { code: "elektrik", name: "Elektrik" }] as Category[],
  bills: [{ id: "b1", categoryCode: "elektrik", billingMonth: "2026-11-01" }] as Bill[],
  payments: [{ id: "p1", occupantId: "o2", categoryCode: "sewa", billingMonth: "2026-11-01" }] as PaymentRecord[],
});
const entry = (patch: Partial<AuditEntry>): AuditEntry => ({
  id: 1, at: "2026-11-11T01:00:00Z", actorId: "o1", action: "", entity: "", entityId: "", oldValue: null, newValue: null, reason: null, ...patch,
});

describe("audit text", () => {
  it("shows old and new values that changed, formatted by type", () => {
    const text = describeEntry(entry({
      action: "bill.amount_set", entity: "bills", entityId: "b1",
      oldValue: { total_sen: 24005, due_date: "2026-11-20" }, newValue: { total_sen: 25000, due_date: "2026-11-20" },
    }));
    expect(text).toMatchObject({ title: "Jumlah bil ditukar", subject: "Elektrik · November 2026", actor: "Amin" });
    expect(text.changes).toEqual([{ label: "Jumlah bil", from: "RM240.05", to: "RM250.00" }]);
  });

  it("names the payer and keeps the reason of a reset", () => {
    const text = describeEntry(entry({
      action: "payment.reset", entity: "payments", entityId: "p1", newValue: { obligation_id: "x", amount_sen: 15000, method: "self_reported" }, reason: "Resit salah",
    }));
    expect(text).toMatchObject({ title: "Bayaran diset semula", subject: "Ali · Sewa Rumah · November 2026 · RM150.00", reason: "Resit salah", changes: [] });
  });

  it("treats a missing or an all-empty old recipient as the first one", () => {
    const newValue = { occupant_id: "o1", qr_path: "recipient/a.png", account_name: null, bank_name: "Maybank", account_number: "1122" };
    const empty = { occupant_id: null, qr_path: null, account_name: null, bank_name: null, account_number: null };
    for (const oldValue of [null, empty]) {
      expect(describeEntry(entry({ action: "recipient.updated", entity: "payment_recipient", entityId: "true", oldValue, newValue })).title).toBe("Penerima bayaran ditetapkan");
    }
    const changed = describeEntry(entry({ action: "recipient.updated", oldValue: newValue, newValue: { ...newValue, occupant_id: "o2", qr_path: "recipient/b.png" } }));
    expect(changed.changes).toEqual([{ label: "Ketua rumah", from: "Amin", to: "Ali" }, { label: "QR DuitNow", from: null, to: "Diganti" }]);
  });

  it("explains a failed scheduled job", () => {
    const text = describeEntry(entry({
      actorId: null, action: "job.bill_failed", entity: "bill_categories", entityId: "sewa",
      newValue: { billing_month: "2026-11-01", error: "SETARA_NO_OCCUPANTS" }, reason: "SETARA_NO_OCCUPANTS",
    }));
    expect(text).toMatchObject({ title: "Bil gagal dicipta", subject: "Sewa Rumah · November 2026", actor: "Sistem", reason: "Tiada penghuni aktif untuk dibahagikan bil." });
  });

  it("still renders an unknown action, entity and person", () => {
    const text = describeEntry(entry({ actorId: "gone", action: "house.renamed", entity: "house", entityId: "1", oldValue: { name: "A", is_active: true }, newValue: { name: "B", is_active: true } }));
    expect(text).toEqual({
      title: "Tindakan lain (house.renamed)", subject: null, actor: "Penghuni tidak dikenali", changes: [{ label: "name", from: "A", to: "B" }], reason: null,
    });
  });
});
