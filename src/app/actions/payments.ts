"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { runAction, type ActionResult } from "@/lib/action-result";
import { getRepository } from "@/lib/data";
import { DataError } from "@/lib/data/errors";

const id = z.string().min(1);
const reason = z.string().trim().min(1, "Sebab wajib diisi.").max(300, "Sebab terlalu panjang.");

const fileOf = (form: FormData, name: string) => {
  const file = form.get(name);
  return file instanceof File && file.size > 0 ? file : null;
};

/**
 * Reports the caller's own payment. FormData fields: `obligationId`, and either `receipt`
 * (File) or `receiptPath` (a file already stored by the Android share target).
 */
export async function submitPaymentAction(form: FormData): Promise<ActionResult<{ paymentId: string }>> {
  const schema = z.object({ obligationId: id, receipt: z.instanceof(File).nullable(), receiptPath: z.string().nullable() });
  const input = {
    obligationId: form.get("obligationId"),
    receipt: fileOf(form, "receipt"),
    receiptPath: form.get("receiptPath"),
  };
  return runAction(schema, input, async ({ obligationId, receipt, receiptPath }) => {
    const repo = await getRepository();
    const me = await repo.me();
    if (!me) throw new DataError("SETARA_NOT_SIGNED_IN");
    // Checked before the upload so a rejected payment leaves no orphan file. submitPayment checks again.
    const obligation = (await repo.listObligations({ occupantId: me.id })).find((o) => o.id === obligationId);
    if (!obligation) throw new DataError("SETARA_NOT_OWNER");
    if (obligation.status === "paid") throw new DataError("SETARA_ALREADY_PAID");
    const path = receipt ? await repo.upload("receipts", me.id, receipt) : receiptPath;
    if (!path) throw new DataError("SETARA_FILE_MISSING");
    const paymentId = await repo.submitPayment(obligationId, path);
    refresh();
    return { paymentId };
  });
}

/**
 * Admin: record a payment for an occupant, or the house head's own share.
 * FormData: `obligationId`, `note` (required), optional `receipt` (File).
 */
export async function recordPaymentAction(form: FormData): Promise<ActionResult> {
  const schema = z.object({ obligationId: id, note: reason, receipt: z.instanceof(File).nullable() });
  const input = { obligationId: form.get("obligationId"), note: form.get("note"), receipt: fileOf(form, "receipt") };
  return runAction(schema, input, async ({ obligationId, note, receipt }) => {
    const repo = await getRepository();
    let receiptPath: string | null = null;
    if (receipt) {
      const obligation = (await repo.listObligations({ unpaidOnly: true })).find((o) => o.id === obligationId);
      if (!obligation) throw new DataError("SETARA_ALREADY_PAID");
      receiptPath = await repo.upload("receipts", obligation.occupantId, receipt);
    }
    await repo.adminRecordPayment(obligationId, note, receiptPath);
    refresh();
    return null;
  });
}

/** Admin: put a payment back to unpaid. The original record is kept. */
export async function resetPaymentAction(input: { paymentId: string; reason: string }): Promise<ActionResult> {
  return runAction(z.object({ paymentId: id, reason }), input, async (v) => {
    await (await getRepository()).resetPayment(v.paymentId, v.reason);
    refresh();
    return null;
  });
}

/** Short-lived URL for a payment's receipt. `url` is null when there is no receipt to show. */
export async function receiptUrlAction(paymentId: string): Promise<ActionResult<{ url: string | null; isPdf: boolean }>> {
  return runAction(id, paymentId, async (pid) => {
    const repo = await getRepository();
    const path = (await repo.getPayment(pid))?.details?.receiptPath;
    return { url: path ? await repo.signedUrl("receipts", path) : null, isPdf: !!path?.endsWith(".pdf") };
  });
}

export async function markNotificationsReadAction(ids: string[]): Promise<ActionResult> {
  return runAction(z.array(id).max(500), ids, async (v) => {
    await (await getRepository()).markNotificationsRead(v);
    refresh();
    return null;
  });
}
