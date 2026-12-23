"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { runAction, type ActionResult } from "@/lib/action-result";
import { getRepository } from "@/lib/data";
import { DataError } from "@/lib/data/errors";

const id = z.string().min(1);
const fullName = z.string().trim().min(1, "Nama wajib diisi.").max(100, "Nama terlalu panjang.");
const isoDate = z.iso.date("Tarikh tidak sah.");

/** Returns the temporary password. Show it once; it cannot be read again. */
export async function createOccupantAction(input: {
  username: string; fullName: string; phone: string; isAdmin: boolean;
}): Promise<ActionResult<{ tempPassword: string }>> {
  const username = z.string().trim().regex(/^[a-z0-9_.]{3,20}$/, "3–20 aksara: huruf kecil, nombor, _ atau .");
  return runAction(z.object({ username, fullName, phone: z.string().trim().max(20, "Nombor terlalu panjang."), isAdmin: z.boolean() }), input, async (v) => {
    const { tempPassword } = await (await getRepository()).createOccupant({ ...v, phone: v.phone || null });
    refresh();
    return { tempPassword };
  });
}

export async function resetPasswordAction(occupantId: string): Promise<ActionResult<{ tempPassword: string }>> {
  return runAction(id, occupantId, async (v) => {
    const result = await (await getRepository()).resetPassword(v);
    refresh();
    return result;
  });
}

export async function updateOccupantAction(input: {
  id: string; fullName: string; phone: string; joinedOn: string; leftOn: string | null;
}): Promise<ActionResult> {
  const schema = z.object({ id, fullName, phone: z.string().trim().max(20, "Nombor terlalu panjang."), joinedOn: isoDate, leftOn: isoDate.nullable() });
  return runAction(schema, input, async ({ id: occupantId, phone, ...rest }) => {
    await (await getRepository()).updateOccupant(occupantId, { ...rest, phone: phone || null });
    refresh();
    return null;
  });
}

export async function setOccupantAdminAction(input: { id: string; isAdmin: boolean }): Promise<ActionResult> {
  return runAction(z.object({ id, isAdmin: z.boolean() }), input, async (v) => {
    await (await getRepository()).setOccupantAdmin(v.id, v.isAdmin);
    refresh();
    return null;
  });
}

export async function setOccupantActiveAction(input: { id: string; isActive: boolean }): Promise<ActionResult> {
  return runAction(z.object({ id, isActive: z.boolean() }), input, async (v) => {
    await (await getRepository()).setOccupantActive(v.id, v.isActive);
    refresh();
    return null;
  });
}

/**
 * FormData: `occupantId`, `accountName`, `bankName`, `accountNumber`, optional `qr` (File).
 * Without a new file the current QR is kept, but only for the same person: a new recipient
 * with the old QR would keep sending money to the previous account.
 */
export async function setRecipientAction(form: FormData): Promise<ActionResult> {
  const qr = form.get("qr");
  const input = {
    occupantId: form.get("occupantId"), accountName: form.get("accountName") ?? "", bankName: form.get("bankName") ?? "",
    accountNumber: form.get("accountNumber") ?? "", qr: qr instanceof File && qr.size > 0 ? qr : null,
  };
  const text = z.string().trim().max(100, "Terlalu panjang.");
  const schema = z.object({ occupantId: id, accountName: text, bankName: text, accountNumber: text, qr: z.instanceof(File).nullable() });
  return runAction(schema, input, async (v) => {
    const repo = await getRepository();
    const current = await repo.getRecipient();
    const kept = current.occupantId === v.occupantId ? current.qrPath : null;
    const qrPath = v.qr ? await repo.upload("house-assets", "recipient", v.qr) : kept;
    if (!qrPath) throw new DataError("SETARA_FILE_MISSING");
    await repo.setRecipient({
      occupantId: v.occupantId, qrPath, accountName: v.accountName || null, bankName: v.bankName || null, accountNumber: v.accountNumber || null,
    });
    refresh();
    return null;
  });
}
