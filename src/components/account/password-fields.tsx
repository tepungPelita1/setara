"use client";

import { FieldGroup } from "@/components/ui/field";
import { PasswordField } from "./password-field";

/** New password + confirmation, and the current one when `current` is set. */
export function PasswordFields({ username, current, errors = {} }: {
  username: string; current?: boolean; errors?: Record<string, string>;
}) {
  return (
    <FieldGroup className="gap-4">
      {/* Tells password managers which account the new password belongs to. */}
      <input type="text" name="username" autoComplete="username" value={username} readOnly hidden />
      {current && <PasswordField name="currentPassword" label="Password sekarang" autoComplete="current-password" error={errors.currentPassword} />}
      <PasswordField name="newPassword" label="Password baharu" autoComplete="new-password" hint="Sekurang-kurangnya 8 aksara." error={errors.newPassword} />
      <PasswordField name="confirmPassword" label="Ulang password baharu" autoComplete="new-password" error={errors.confirmPassword} />
    </FieldGroup>
  );
}

export function readPasswords(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "");
  return { currentPassword: text("currentPassword"), newPassword: text("newPassword"), confirmPassword: text("confirmPassword") };
}
