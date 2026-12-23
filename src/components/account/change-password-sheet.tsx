"use client";

import { useId } from "react";
import { changePasswordAction } from "@/app/actions/session";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { FormAlert } from "@/components/setara/form-alert";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";
import { ERROR_MESSAGES } from "@/lib/data/errors";
import { PasswordFields, readPasswords } from "./password-fields";

export function ChangePasswordSheet({ open, onOpenChange, username }: {
  open: boolean; onOpenChange: (open: boolean) => void; username: string;
}) {
  const formId = useId();
  const { pending, failure, submit, reset } = useSubmit();
  // The data layer answers a wrong current password with the login error; name the field instead.
  const errors = failure?.error === ERROR_MESSAGES.SETARA_BAD_CREDENTIALS
    ? { currentPassword: "Password sekarang salah." }
    : failure?.fieldErrors ?? {};

  function change(next: boolean) {
    if (pending) return;
    if (!next) reset();
    onOpenChange(next);
  }
  function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = readPasswords(event.currentTarget);
    submit(() => changePasswordAction(input), { success: "Password ditukar", onSuccess: () => onOpenChange(false) });
  }

  return (
    <BottomSheet
      open={open} onOpenChange={change} title="Tukar password" description="Lupa password sekarang? Minta admin rumah set semula."
      footer={<SubmitButton type="submit" form={formId} size="lg" className="w-full" pending={pending}>Simpan password</SubmitButton>}
    >
      <form id={formId} onSubmit={save} className="flex flex-col gap-4 pt-2">
        <PasswordFields current username={username} errors={errors} />
        <FormAlert message={Object.keys(errors).length > 0 ? null : failure?.error} />
      </form>
    </BottomSheet>
  );
}
