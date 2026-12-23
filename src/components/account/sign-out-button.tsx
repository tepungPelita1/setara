"use client";

import type { ComponentProps } from "react";
import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/session";
import { FormAlert } from "@/components/setara/form-alert";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";

export function SignOutButton({ className }: Pick<ComponentProps<typeof SubmitButton>, "className">) {
  const { pending, failure, submit } = useSubmit();

  function signOut() {
    submit(async () => {
      await signOutAction(); // redirects to /log-masuk
      return { ok: true, data: null };
    });
  }

  return (
    <>
      <SubmitButton variant="ghost" className={className} pending={pending} onClick={signOut}>
        {!pending && <LogOut data-icon="inline-start" />}
        Log keluar
      </SubmitButton>
      <FormAlert message={failure?.error} />
    </>
  );
}
