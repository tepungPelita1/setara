"use server";

import { redirect, RedirectType } from "next/navigation";
import { z } from "zod";
import { runAction, type ActionResult } from "@/lib/action-result";
import { getRepository } from "@/lib/data";

const credentials = z.object({
  username: z.string().trim().toLowerCase().min(1, "Isi username anda."),
  password: z.string().min(1, "Isi password anda."),
});

/** Signs in, then redirects home or to the forced password change. */
export async function signInAction(input: { username: string; password: string }): Promise<ActionResult> {
  return runAction(credentials, input, async ({ username, password }) => {
    const me = await (await getRepository()).signIn(username, password);
    redirect(me.mustChangePassword ? "/tukar-password" : "/", RedirectType.replace);
  });
}

export async function signOutAction(): Promise<void> {
  await (await getRepository()).signOut();
  redirect("/log-masuk");
}

const passwordChange = z
  .object({
    currentPassword: z.string().min(1, "Isi password sekarang.").nullable(),
    newPassword: z.string().min(8, "Password mesti sekurang-kurangnya 8 aksara.").max(72, "Password terlalu panjang."),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Password tak sama." });

/** `currentPassword: null` only for the forced change at first login. */
export async function changePasswordAction(input: {
  currentPassword: string | null; newPassword: string; confirmPassword: string;
}): Promise<ActionResult> {
  return runAction(passwordChange, input, async ({ currentPassword, newPassword }) => {
    await (await getRepository()).changePassword(currentPassword, newPassword);
    return null;
  });
}
