"use client";

import { useId } from "react";
import { signInAction } from "@/app/actions/session";
import { FormAlert } from "@/components/setara/form-alert";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordField, clearOnHide } from "./password-field";

export function LoginForm() {
  const id = useId();
  const { pending, failure, submit } = useSubmit();
  const errors = failure?.fieldErrors ?? {};
  const fieldFailed = Object.keys(errors).length > 0;

  function signIn(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = { username: String(data.get("username") ?? ""), password: String(data.get("password") ?? "") };
    submit(() => signInAction(input));
  }

  return (
    // method="post": if the form is sent before hydration, the password must not end up in the URL.
    <form ref={clearOnHide} method="post" onSubmit={signIn} className="flex flex-col gap-5">
      <FieldGroup className="gap-5">
        <Field data-invalid={errors.username ? true : undefined}>
          <FieldLabel htmlFor={id}>Username</FieldLabel>
          {/* Shown in lower case; the action lowercases the value itself. */}
          <Input
            id={id} name="username" className="lowercase" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
            enterKeyHint="next" aria-invalid={errors.username ? true : undefined} aria-describedby={errors.username ? `${id}-error` : undefined}
          />
          <FieldError id={`${id}-error`}>{errors.username}</FieldError>
        </Field>
        <PasswordField name="password" label="Password" autoComplete="current-password" enterKeyHint="go" error={errors.password} />
      </FieldGroup>
      <FormAlert message={fieldFailed ? null : failure?.error} />
      <SubmitButton type="submit" size="lg" className="w-full" pending={pending}>Log masuk</SubmitButton>
    </form>
  );
}
