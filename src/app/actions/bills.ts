"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { runAction, type ActionResult } from "@/lib/action-result";
import { getRepository, type CategoryCode } from "@/lib/data";
import { MAX_AMOUNT_SEN, parseRM } from "@/lib/money";

const id = z.string().min(1);
const code = z.enum(["sewa", "wifi", "air", "elektrik"]);
const isoDate = z.iso.date("Tarikh tidak sah.");
/** Accepts what the admin typed ("240.05") and yields integer sen. */
const amount = z.string().transform((text, ctx) => {
  const sen = parseRM(text);
  if (sen === null) {
    ctx.addIssue({ code: "custom", message: `Masukkan jumlah yang sah, contoh 240.05 (maksimum RM${MAX_AMOUNT_SEN / 100}).` });
    return z.NEVER;
  }
  return sen;
});
const optionalFile = z.instanceof(File).nullable();
const fileOf = (form: FormData, name: string) => {
  const f = form.get(name);
  return f instanceof File && f.size > 0 ? f : null;
};

/** FormData: `billId`, `amount` (text), `dueDate`, optional `statement` (File). */
export async function setBillAmountAction(form: FormData): Promise<ActionResult> {
  const schema = z.object({ billId: id, amount, dueDate: isoDate, statement: optionalFile });
  const input = { billId: form.get("billId"), amount: form.get("amount"), dueDate: form.get("dueDate"), statement: fileOf(form, "statement") };
  return runAction(schema, input, async (v) => {
    const repo = await getRepository();
    const statementPath = v.statement ? await repo.upload("bill-statements", v.billId, v.statement) : null;
    await repo.setBillAmount(v.billId, { totalSen: v.amount, dueDate: v.dueDate, statementPath });
    refresh();
    return null;
  });
}

/** FormData: `billId`, `statement` (File). Allowed even after the amount is locked. */
export async function setBillStatementAction(form: FormData): Promise<ActionResult> {
  const schema = z.object({ billId: id, statement: z.instanceof(File, { message: "Pilih fail penyata." }) });
  return runAction(schema, { billId: form.get("billId"), statement: fileOf(form, "statement") }, async (v) => {
    const repo = await getRepository();
    await repo.setBillStatement(v.billId, await repo.upload("bill-statements", v.billId, v.statement));
    refresh();
    return null;
  });
}

export async function setBillDueDateAction(input: { billId: string; dueDate: string }): Promise<ActionResult> {
  return runAction(z.object({ billId: id, dueDate: isoDate }), input, async (v) => {
    await (await getRepository()).setBillDueDate(v.billId, v.dueDate);
    refresh();
    return null;
  });
}

/** Creates this month's missing bills. Returns how many were new. */
export async function createMonthBillsAction(): Promise<ActionResult<{ created: number }>> {
  return runAction(z.null(), null, async () => {
    const repo = await getRepository();
    const before = (await repo.listBills()).length;
    for (const c of await repo.listCategories()) await repo.createBillNow(c.code);
    refresh();
    return { created: (await repo.listBills()).length - before };
  });
}

/** `amount` is the typed text for fixed categories and null for variable ones. */
export async function updateCategoryAction(input: {
  code: CategoryCode; billingDay: number; dueDay: number; amount: string | null;
}): Promise<ActionResult> {
  const day = z.number({ message: "Isi hari 1 hingga 31." }).int().min(1, "Isi hari 1 hingga 31.").max(31, "Isi hari 1 hingga 31.");
  const sen = input.amount === null ? null : parseRM(String(input.amount));
  if (input.amount !== null && sen === null) {
    return { ok: false, error: "Masukkan jumlah yang sah.", fieldErrors: { amount: "Masukkan jumlah yang sah, contoh 1200.00." } };
  }
  return runAction(z.object({ code, billingDay: day, dueDay: day }), input, async (v) => {
    await (await getRepository()).updateCategory(v.code, { billingDay: v.billingDay, dueDay: v.dueDay, defaultAmountSen: sen });
    refresh();
    return null;
  });
}
