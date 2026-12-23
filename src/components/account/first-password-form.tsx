"use client";

import { useRouter } from "next/navigation";
import { changePasswordAction } from "@/app/actions/session";
import { FormAlert } from "@/components/setara/form-alert";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";
import { ERROR_MESSAGES } from "@/lib/data/errors";
import { clearOnHide } from "./password-field";
import { PasswordFields, readPasswords } from "./password-fields";

/** Forced change after signing in with a temporary password. */
export function FirstPasswordForm({ username }: { username: string }) {
  const router = useRouter();
  const { pending, failure, submit } = useSubmit();
  const errors = failure?.fieldErrors ?? {};
  // Without a current password, "bad credentials" means the change is no longer due (done in another tab).
  const message = failure?.error === ERROR_MESSAGES.SETARA_BAD_CREDENTIALS
    ? "Password akaun ini dah pun ditukar. Muat semula halaman untuk teruskan."
    : failure?.error;

  function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = { ...readPasswords(event.currentTarget), currentPassword: null };
    submit(() => changePasswordAction(input), { success: "Password ditukar", onSuccess: () => router.replace("/") });
  }

  return (
    <form ref={clearOnHide} method="post" onSubmit={save} className="flex flex-col gap-5">
      <PasswordFields username={username} errors={errors} />
      <FormAlert message={Object.keys(errors).length > 0 ? null : message} />
      <SubmitButton type="submit" size="lg" className="w-full" pending={pending}>Simpan & teruskan</SubmitButton>
    </form>
  );
}
