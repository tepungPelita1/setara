import { beforeEach, describe, expect, it } from "vitest";
import { createDemoRepository } from "@/lib/data/demo/repository";
import { DEMO_PASSWORD, runDailyJobs, seedDemoDb, type DemoDb } from "@/lib/data/demo/store";
import type { Repository } from "@/lib/data/repository";
import { deadlineAt } from "@/lib/dates";

const TODAY = "2026-11-15";
const NOW = Date.parse(`${TODAY}T12:00:00+08:00`);
const MONTH = "2026-11-01";
const png = () => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3])], "resit.png", { type: "image/png" });

let db: DemoDb;
function client(now: () => number = () => NOW): Repository {
  let token: string | null = null;
  return createDemoRepository(db, { get: async () => token, set: async (t) => { token = t; }, clear: async () => { token = null; } }, now);
}
async function as(username: string, now?: () => number) {
  const repo = client(now);
  await repo.signIn(username, DEMO_PASSWORD);
  return repo;
}
const idOf = (username: string) => db.occupants.find((o) => o.username === username)!.id;
async function obligation(repo: Repository, username: string, code: string) {
  return (await repo.listObligations({ month: MONTH, occupantId: idOf(username) })).find((o) => o.categoryCode === code)!;
}
const bill = async (repo: Repository, code: string) => (await repo.listBills({ month: MONTH })).find((b) => b.categoryCode === code)!;

beforeEach(() => { db = seedDemoDb(TODAY); });

describe("seed", () => {
  it("never tells someone who has paid that a bill is due or late", () => {
    const paid = new Set(db.payments.filter((p) => !p.voidedAt).map((p) => p.obligationId));
    const wrong = db.notifications.filter((n) => (n.kind === "overdue" || n.kind === "deadline_soon")
      && db.obligations.some((o) => o.billId === n.billId && o.occupantId === n.occupantId && paid.has(o.id)));
    expect(wrong).toEqual([]);
    expect(db.notifications.some((n) => n.kind === "deadline_soon" || n.kind === "overdue")).toBe(true);
  });
});

describe("session", () => {
  it("rejects a wrong password and signed-out reads", async () => {
    await expect(client().signIn("ali", "salah")).rejects.toMatchObject({ code: "SETARA_BAD_CREDENTIALS" });
    await expect(client().listBills()).rejects.toMatchObject({ code: "SETARA_NOT_SIGNED_IN" });
  });
  it("signs a deactivated occupant out everywhere and keeps the obligations", async () => {
    const ali = await as("ali");
    const admin = await as("amin");
    const before = db.obligations.filter((o) => o.occupantId === idOf("ali")).length;
    await admin.setOccupantActive(idOf("ali"), false);
    expect(await ali.me()).toBeNull();
    await expect(client().signIn("ali", DEMO_PASSWORD)).rejects.toMatchObject({ code: "SETARA_NOT_OCCUPANT" });
    expect(db.obligations.filter((o) => o.occupantId === idOf("ali"))).toHaveLength(before);
  });
  it("only skips the current password during the forced change", async () => {
    const raj = await as("raj");
    await raj.changePassword(null, "kata-laluan-baru");
    expect((await raj.me())!.mustChangePassword).toBe(false);
    await expect(raj.changePassword(null, "satu-lagi-baru")).rejects.toMatchObject({ code: "SETARA_BAD_CREDENTIALS" });
  });
  it("forces a new password after an admin reset", async () => {
    const ali = await as("ali");
    const { tempPassword } = await (await as("amin")).resetPassword(idOf("ali"));
    expect(await ali.me()).toBeNull();
    expect((await client().signIn("ali", tempPassword)).mustChangePassword).toBe(true);
  });
});

describe("payments", () => {
  it("marks an obligation paid at once, locks the bill and rejects a second submission", async () => {
    const abu = await as("abu");
    const ob = await obligation(abu, "abu", "elektrik");
    const path = await abu.upload("receipts", idOf("abu"), png());
    await abu.submitPayment(ob.id, path);
    expect(await obligation(abu, "abu", "elektrik")).toMatchObject({ status: "paid", paidLate: false, method: "self_reported" });
    expect((await bill(abu, "elektrik")).lockedAt).not.toBeNull();
    await expect(abu.submitPayment(ob.id, path)).rejects.toMatchObject({ code: "SETARA_ALREADY_PAID" });
  });
  it("rejects paying for someone else and using someone else's file", async () => {
    const abu = await as("abu");
    const theirs = await obligation(abu, "hakim", "elektrik");
    const own = await abu.upload("receipts", idOf("abu"), png());
    await expect(abu.submitPayment(theirs.id, own)).rejects.toMatchObject({ code: "SETARA_NOT_OWNER" });
    await expect(abu.upload("receipts", idOf("hakim"), png())).rejects.toMatchObject({ code: "SETARA_NOT_ADMIN" });
    const mine = await obligation(abu, "abu", "elektrik");
    await expect(abu.submitPayment(mine.id, `${idOf("abu")}/tiada.png`)).rejects.toMatchObject({ code: "SETARA_FILE_MISSING" });
  });
  it("keeps the original after a reset and allows a new submission", async () => {
    const admin = await as("amin");
    const siti = await as("siti");
    const ob = await obligation(siti, "siti", "sewa");
    await expect(admin.resetPayment(ob.paymentId!, "  ")).rejects.toMatchObject({ code: "SETARA_REASON_REQUIRED" });
    await expect(siti.resetPayment(ob.paymentId!, "x")).rejects.toMatchObject({ code: "SETARA_NOT_ADMIN" });
    await admin.resetPayment(ob.paymentId!, "Resit salah");
    expect((await obligation(siti, "siti", "sewa")).status).toBe("overdue");
    expect((await siti.getPayment(ob.paymentId!))!.details).toMatchObject({ voidReason: "Resit salah" });
    expect((await siti.listNotifications(1))[0]).toMatchObject({ kind: "payment_reset", payload: { reason: "Resit salah" } });
    await siti.submitPayment(ob.id, await siti.upload("receipts", idOf("siti"), png()));
    expect(await obligation(siti, "siti", "sewa")).toMatchObject({ status: "paid", paidLate: true });
  });
  it("hides receipts and reasons from other occupants", async () => {
    const abu = await as("abu");
    const p = (await abu.listPayments({ month: MONTH, occupantId: idOf("ali") }))[0];
    expect(p.details).toBeNull();
    const path = (await (await as("ali")).getPayment(p.id))!.details!.receiptPath!;
    expect(await abu.signedUrl("receipts", path)).toBeNull();
    expect(await (await as("amin")).signedUrl("receipts", path)).not.toBeNull();
  });
  it("turns overdue at midnight MYT after the due date", async () => {
    let now = deadlineAt("2026-11-15") - 1000;
    const farah = await as("farah", () => now);
    expect((await obligation(farah, "farah", "wifi")).status).toBe("unpaid");
    now += 1000;
    expect((await obligation(farah, "farah", "wifi")).status).toBe("overdue");
  });
});

describe("bills", () => {
  it("splits a variable bill and shows the surplus", async () => {
    const admin = await as("amin");
    const air = await bill(admin, "air");
    expect(air).toMatchObject({ isPending: true, obligationCount: 0 });
    await admin.setBillAmount(air.id, { totalSen: 24005 });
    expect(await bill(admin, "air")).toMatchObject({ shareSen: 3010, surplusSen: 75, obligationCount: 8, isPending: false });
  });
  it("locks the amount after the first payment, even when that payment is reset", async () => {
    const admin = await as("amin");
    const sewa = await bill(admin, "sewa");
    await expect(admin.setBillAmount(sewa.id, { totalSen: 1000 })).rejects.toMatchObject({ code: "SETARA_BILL_LOCKED" });
    for (const p of await admin.listPayments({ month: MONTH })) if (p.billId === sewa.id && !p.voidedAt) await admin.resetPayment(p.id, "ujian");
    await expect(admin.setBillAmount(sewa.id, { totalSen: 1000 })).rejects.toMatchObject({ code: "SETARA_BILL_LOCKED" });
  });
  it("leaves existing bills alone when a category changes", async () => {
    const admin = await as("amin");
    await admin.updateCategory("sewa", { billingDay: 1, dueDay: 7, defaultAmountSen: 160000 });
    expect((await bill(admin, "sewa")).totalSen).toBe(120000);
    await admin.createBillNow("sewa", "2026-12-01");
    expect((await admin.listBills({ month: "2026-12-01" }))[0]).toMatchObject({ totalSen: 160000, shareSen: 20000 });
    await expect(admin.createBillNow("sewa", "2026-10-01")).rejects.toMatchObject({ code: "SETARA_INVALID_MONTH" });
  });
  it("runs the daily job twice without duplicates", () => {
    const count = () => [db.bills.length, db.notifications.length];
    runDailyJobs(db, "2026-12-01");
    const once = count();
    runDailyJobs(db, "2026-12-01");
    expect(count()).toEqual(once);
  });
});

describe("people", () => {
  it("protects the recipient, yourself and the last admin", async () => {
    const amin = await as("amin");
    const hakim = await as("hakim");
    await expect(hakim.setOccupantAdmin(idOf("amin"), false)).rejects.toMatchObject({ code: "SETARA_IS_RECIPIENT" });
    await expect(amin.setOccupantActive(idOf("amin"), false)).rejects.toMatchObject({ code: "SETARA_SELF_DEACTIVATE" });
    await amin.setOccupantAdmin(idOf("hakim"), false);
    await expect(amin.setOccupantAdmin(idOf("amin"), false)).rejects.toMatchObject({ code: "SETARA_LAST_ADMIN" });
  });
  it("keeps the audit log to admins and records reasons", async () => {
    await expect((await as("ali")).listAudit()).rejects.toMatchObject({ code: "SETARA_NOT_ADMIN" });
    const admin = await as("amin");
    const ob = await obligation(admin, "farah", "wifi");
    await admin.adminRecordPayment(ob.id, "Bayar tunai");
    expect((await admin.listAudit({ limit: 1 }))[0]).toMatchObject({ action: "payment.recorded", reason: "Bayar tunai" });
  });
  it("rejects files whose content is not an allowed type", async () => {
    const ali = await as("ali");
    const fake = new File(["<svg onload=alert(1)>"], "resit.png", { type: "image/png" });
    await expect(ali.upload("receipts", idOf("ali"), fake)).rejects.toMatchObject({ code: "SETARA_FILE_TYPE" });
  });
});
