import { beforeEach, describe, expect, it } from "vitest";
import { createDemoRepository } from "@/lib/data/demo/repository";
import { DEMO_PASSWORD, seedDemoDb, type DemoDb } from "@/lib/data/demo/store";
import { loadHouseMonth } from "../load-house-month";
import { settledCount } from "../month-summary";
import type { HouseMatrix } from "../types";

const TODAY = "2026-11-15";
const NOW = Date.parse(`${TODAY}T12:00:00+08:00`);
const MONTH = "2026-11-01";
const LAST_MONTH = "2026-10-01"; // Hakim paid WiFi in cash, recorded by Amin with a note

let db: DemoDb;
async function as(username: string) {
  let token: string | null = null;
  const repo = createDemoRepository(db, { get: async () => token, set: async (t) => { token = t; }, clear: async () => { token = null; } }, () => NOW);
  const me = await repo.signIn(username, DEMO_PASSWORD);
  return { repo, me, load: async (month: string) => (await loadHouseMonth(repo, me, month)).matrix };
}
const row = (matrix: HouseMatrix, name: string) => matrix.rows.find((r) => r.occupant.name === name);
const cell = (matrix: HouseMatrix, name: string, bill: string) =>
  row(matrix, name)!.cells[matrix.bills.findIndex((b) => b.shortName === bill)];

beforeEach(() => { db = seedDemoDb(TODAY); });

describe("buildMatrix privacy", () => {
  it("sends an occupant only their own payment ids, and no notes or receipt paths", async () => {
    const siti = await as("siti");
    const matrix = await siti.load(LAST_MONTH);
    for (const r of matrix.rows) {
      for (const c of r.cells) expect(c?.payment?.details != null).toBe(r.occupant.isMe);
    }
    const sent = JSON.stringify(matrix);
    for (const p of db.payments) {
      if (p.receiptPath) expect(sent).not.toContain(p.receiptPath);
      if (p.note) expect(sent).not.toContain(p.note);
      if (p.voidReason) expect(sent).not.toContain(p.voidReason);
      const owner = db.obligations.find((o) => o.id === p.obligationId)!.occupantId;
      if (owner !== siti.me.id) expect(sent).not.toContain(p.id);
    }
    expect(cell(matrix, "Hakim", "WiFi")!.payment).toMatchObject({ method: "admin_recorded", recordedBy: "Amin", details: null });
  });
  it("gives the owner and admins the note, but still no receipt path", async () => {
    for (const username of ["hakim", "amin"]) {
      const matrix = await (await as(username)).load(LAST_MONTH);
      expect(cell(matrix, "Hakim", "WiFi")!.payment!.details!.note).toBe("Bayar tunai kepada Amin");
      const sent = JSON.stringify(matrix);
      for (const p of db.payments) if (p.receiptPath) expect(sent).not.toContain(p.receiptPath);
    }
  });
});

describe("buildMatrix rows", () => {
  it("marks the viewer, and the payment recipient", async () => {
    const amin = await (await as("amin")).load(MONTH);
    expect(amin.viewer).toEqual({ isAdmin: true, isRecipient: true });
    expect(amin.rows.filter((r) => r.occupant.isMe).map((r) => r.occupant.name)).toEqual(["Amin"]);
    expect((await (await as("ali")).load(MONTH)).viewer).toEqual({ isAdmin: false, isRecipient: false });
  });
  it("shows a pending column, and no share for someone who joined later", async () => {
    const admin = await as("amin");
    await admin.repo.createOccupant({ username: "zul", fullName: "Zul bin Omar", phone: null, isAdmin: false });
    const matrix = await admin.load(MONTH);
    expect(matrix.bills.find((b) => b.shortName === "Air")!.isPending).toBe(true);
    expect(cell(matrix, "Zul", "Air")).toEqual({ obligationId: null, status: "pending", amountSen: null, payment: null });
    expect(cell(matrix, "Zul", "Sewa")).toBeNull();
    expect(settledCount(matrix).total).toBe(8);
  });
  it("keeps an inactive occupant only where they have a share", async () => {
    const admin = await as("amin");
    await admin.repo.setOccupantActive(db.occupants.find((o) => o.username === "farah")!.id, false);
    const matrix = await admin.load(MONTH);
    expect(row(matrix, "Farah")!.occupant.isActive).toBe(false);
    expect(cell(matrix, "Farah", "Sewa")).not.toBeNull();
    expect(cell(matrix, "Farah", "Air")).toBeNull();
    expect(row(await admin.load("2027-01-01"), "Farah")).toBeUndefined();
  });
});
