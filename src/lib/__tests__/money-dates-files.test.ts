import { describe, expect, it } from "vitest";
import { addMonths, billDates, deadlineAt, dueText, mytDate, relativeDeadline, shortDate, todayMYT } from "@/lib/dates";
import { sniffType } from "@/lib/files";
import { allocateShare, formatRM, parseRM, senToInput } from "@/lib/money";

describe("money", () => {
  it("formats sen as RM", () => {
    expect(formatRM(123030)).toBe("RM1,230.30");
    expect(formatRM(5)).toBe("RM0.05");
    expect(formatRM(100000000)).toBe("RM1,000,000.00");
  });
  it("parses typed amounts without float error", () => {
    expect(parseRM("240.05")).toBe(24005);
    expect(parseRM("1,234.5")).toBe(123450);
    expect(parseRM(" RM 19.99 ")).toBe(1999);
    expect(parseRM("1.15")).toBe(115);
  });
  it.each(["", "0", "0.00", "-5", "abc", "1.234", "12,34", "1e3", "1000000.01"])("rejects %j", (text) => {
    expect(parseRM(text)).toBeNull();
  });
  it("round-trips through the amount input", () => {
    for (const sen of [1, 10, 115, 24005, 120000]) expect(parseRM(senToInput(sen))).toBe(sen);
  });
  it("rounds shares up to 10 sen (PRD 8)", () => {
    expect(allocateShare(120000, 8)).toBe(15000);
    expect(allocateShare(24005, 8)).toBe(3010);
    expect(allocateShare(24005, 8) * 8 - 24005).toBe(75);
    expect(allocateShare(1, 8)).toBe(10);
    expect(allocateShare(24005, 1)).toBe(24010);
  });
});

describe("dates", () => {
  it("uses the Malaysian calendar day", () => {
    expect(mytDate("2026-11-07T15:59:59Z")).toBe("2026-11-07");
    expect(mytDate("2026-11-07T16:00:00Z")).toBe("2026-11-08");
    expect(todayMYT(Date.parse("2026-12-31T16:00:00Z"))).toBe("2027-01-01");
  });
  it("passes the deadline at midnight MYT after the due date", () => {
    expect(new Date(deadlineAt("2026-11-07")).toISOString()).toBe("2026-11-07T16:00:00.000Z");
  });
  it("clamps billing days to the month and rolls an earlier due day over", () => {
    expect(billDates(31, 31, "2027-02-01")).toEqual({ billedOn: "2027-02-28", dueDate: "2027-02-28" });
    expect(billDates(31, 31, "2028-02-01").billedOn).toBe("2028-02-29");
    expect(billDates(25, 5, "2026-12-01")).toEqual({ billedOn: "2026-12-25", dueDate: "2027-01-05" });
    expect(billDates(1, 7, "2026-11-01")).toEqual({ billedOn: "2026-11-01", dueDate: "2026-11-07" });
  });
  it("moves across years by month", () => {
    expect(addMonths("2026-12-01", 1)).toBe("2027-01-01");
    expect(addMonths("2026-01-01", -2)).toBe("2025-11-01");
  });
  it("writes Malay dates and deadlines", () => {
    expect(shortDate("2026-08-03")).toBe("3 Ogo");
    expect(relativeDeadline("2026-11-20", "2026-11-15")).toBe("5 hari lagi");
    expect(relativeDeadline("2026-11-15", "2026-11-15")).toBe("Tamat hari ini");
    expect(dueText("2026-11-07", "2026-11-15")).toBe("Lewat 8 hari (tamat 7 Nov)");
  });
});

describe("file sniffing", () => {
  const bytes = (...b: (number | string)[]) => new Uint8Array(b.flatMap((x) => (typeof x === "string" ? [...x].map((c) => c.charCodeAt(0)) : [x])));
  it("recognises allowed types by content", () => {
    expect(sniffType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffType(bytes(0x89, "PNG"))).toBe("image/png");
    expect(sniffType(bytes("RIFF", 0, 0, 0, 0, "WEBP"))).toBe("image/webp");
    expect(sniffType(bytes("%PDF-1.7"))).toBe("application/pdf");
  });
  it("rejects everything else", () => {
    expect(sniffType(bytes("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffType(bytes())).toBeNull();
  });
});
