"use client";

import { useId, useLayoutEffect, useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";

/**
 * Ref for a form with password fields. Next.js keeps a page in the DOM after navigating away,
 * so whatever was typed is cleared when the page is hidden.
 */
export function clearOnHide(form: HTMLFormElement | null) {
  return () => form?.reset();
}

/** Labelled password input with a show/hide button. Uncontrolled: read it with `FormData`. */
export function PasswordField({ label, hint, error, ...props }: Omit<ComponentProps<"input">, "id" | "type"> & {
  name: string; label: string; hint?: string; error?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  useLayoutEffect(() => () => setVisible(false), []);

  const noteId = error || hint ? `${id}-note` : undefined;
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupInput
          id={id} type={visible ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false}
          aria-invalid={error ? true : undefined} aria-describedby={noteId} {...props}
        />
        <InputGroupAddon align="inline-end" className="py-0 pr-1.5">
          <InputGroupButton
            size="icon-sm" className="size-11 focus-visible:ring-inset focus-visible:ring-offset-0"
            aria-label={visible ? "Sembunyikan password" : "Tunjukkan password"} aria-controls={id}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {error ? <FieldError id={noteId}>{error}</FieldError> : hint && <FieldDescription id={noteId}>{hint}</FieldDescription>}
    </Field>
  );
}
