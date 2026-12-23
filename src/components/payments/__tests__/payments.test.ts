import { describe, expect, it } from "vitest";
import { createDemoRepository } from "@/lib/data/demo/repository";
import { DEMO_PASSWORD, seedDemoDb } from "@/lib/data/demo/store";
import type { AppNotification, NotificationKind, PaymentRecord } from "@/lib/data/types";
import { buildHistory, entryMeta, paidInYear } from "../history";
import { noticeTime, toNotice } from "../notices";
import { isOwnReceiptPath } from "../shared-receipt";

const TODAY = "2026-11-15";
const NOW = Date.parse(`${TODAY}T12:00:00+08:00`);

async function historyOf(username: string) {
  let token: string | null = null;
  const repo = createDemoRepository(seedDemoDb(TODAY), { get: async () => token, set: async (t) => { token = t; }, clear: async () => { token = null; } }, () => NOW);
  const me = await repo.signIn(username, DEMO_PASSWORD);
  const [obligations, payments, categories, occupants] = await Promise.all([
    repo.listObligations({ occupantId: me.id }), repo.listPayments({ occupantId: me.id }), repo.listCategories(), repo.listOccupants(),
  ]);
  return { payments, months: buildHistory(obligations, payments, { categories, occupants, meId: me.id }) };
}

describe("history", () => {
  it("groups by month, newest first, and keeps a reset payment next to its replacement", async () => {
    const { months } = await historyOf("abu");
    expect(months.map((m) => m.month)).toEqual(["2026-11-01", "2026-10-01", "2026-09-01"]);
    const rent = months[1].entries.filter((e) => e.billName === "Sewa Rumah");
    expect(rent.map((e) => e.state)).toEqual(["paid", "reset"]);
    expect(rent[1].payment?.reset).toMatchObject({ by: "Admin (Amin)", reason: "Resit bukan untuk sewa bulan ini" });
    expect(entryMeta(rent[1], TODAY)).toBe("Diset semula 3 Okt: Resit bukan untuk sewa bulan ini");
  });
  it("names the status in every row", async () => {
    const lines = (await historyOf("amin")).months[0].entries.map((e) => [e.billName, entryMeta(e, TODAY)]);
    expect(Object.fromEntries(lines)["Sewa Rumah"]).toBe("Lewat 8 hari");
    expect(Object.fromEntries(lines)["Elektrik"]).toBe("Belum Bayar · 5 hari lagi");
  });
  it("marks late and admin-recorded payments", async () => {
    const raj = (await historyOf("raj")).months[2].entries[0];
    expect(entryMeta(raj, TODAY)).toContain("selepas tarikh akhir");
    const cash = (await historyOf("hakim")).months[1].entries[1];
    expect(cash.payment).toMatchObject({ by: "Admin (Amin)", hasReceipt: false, note: "Bayar tunai kepada Amin" });
    expect(entryMeta(cash, TODAY)).toContain("direkod admin");
  });
  it("totals the year without reset payments, by Malaysian date", () => {
    const p = (submittedAt: string, voidedAt: string | null = null) => ({ submittedAt, voidedAt, amountSen: 1000 }) as PaymentRecord;
    // 16:30 UTC on 31 Dec is already 1 Jan in Malaysia.
    expect(paidInYear([p("2026-01-05T00:00:00Z"), p("2026-02-05T00:00:00Z", "2026-02-06T00:00:00Z"), p("2025-12-31T16:30:00Z"), p("2025-12-31T15:30:00Z")], "2026")).toBe(2000);
  });
});

describe("notices", () => {
  const notice = (kind: NotificationKind, payload: AppNotification["payload"] = {}, unpaid = true, isAdmin = false) =>
    toNotice(
      { id: "n", kind, billId: "b", paymentId: null, readAt: null, createdAt: "2026-11-15T01:00:00Z", payload: { category_name: "Air", amount_sen: 1030, due_date: "2026-11-20", ...payload } },
      { categories: [], bills: [{ id: "b", billingMonth: "2026-11-01" }], unpaid: unpaid ? [{ id: "o", billId: "b" }] : [], isAdmin, today: TODAY },
    );
  it("takes the month from the bill when the payload has none", () => {
    expect(notice("new_bill").text).toBe("Bil Air Nov 2026 dah keluar, bahagian anda RM10.30, tarikh akhir 20 Nov.");
    expect(notice("overdue").text).toBe("Bil Air Nov 2026 (RM10.30) dah lewat, tarikh akhirnya 20 Nov.");
    expect(notice("payment_reset", { reason: "Resit salah" }).text).toBe("Bayaran anda untuk Air Nov 2026 (RM10.30) diset semula oleh admin: “Resit salah”");
  });
  it("links to the pay page only while the bill is unpaid", () => {
    expect(notice("deadline_soon").href).toBe("/bayar/o");
    expect(notice("deadline_soon", {}, false).href).toBe("/rumah?bulan=2026-11");
    expect(notice("payment_reset", {}, false).href).toBe("/sejarah");
    expect(notice("bill_needs_amount", {}, false, true).href).toBe("/urus/bil");
    expect(notice("bill_needs_amount", {}, false).href).toBe("/rumah?bulan=2026-11");
  });
  it("shows the time in Malaysia", () => {
    expect(noticeTime("2026-11-14T17:00:00Z", TODAY)).toBe("Hari ini, 01:00");
    expect(noticeTime("2026-11-14T01:00:00Z", TODAY)).toBe("Semalam, 09:00");
    expect(noticeTime("2026-11-07T01:00:00Z", TODAY)).toBe("7 Nov, 09:00");
  });
});

describe("shared receipt path", () => {
  it("accepts only a file directly in the occupant's own folder", () => {
    expect(isOwnReceiptPath("me/abc-1.png", "me")).toBe(true);
    for (const bad of ["you/abc.png", "me/../you/abc.png", "me/a/b.png", "me/", "mee/abc.png", undefined, ["me/abc.png"]]) {
      expect(isOwnReceiptPath(bad, "me")).toBe(false);
    }
  });
});
