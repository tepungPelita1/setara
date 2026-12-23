"use client";

import { useId, type ComponentProps } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Labelled input with its hint or error, linked for screen readers. */
export function TextField({ label, description, error, onValueChange, ...input }: Omit<ComponentProps<typeof Input>, "id" | "onChange"> & {
  label: string; description?: string; error?: string; onValueChange: (value: string) => void;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id} aria-invalid={error ? true : undefined} aria-describedby={error || description ? noteId : undefined}
        onChange={(e) => onValueChange(e.target.value)} {...input}
      />
      {error ? <FieldError id={noteId}>{error}</FieldError> : description && <FieldDescription id={noteId}>{description}</FieldDescription>}
    </Field>
  );
}
