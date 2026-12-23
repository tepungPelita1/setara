"use client";

import { useId, useState, type ReactNode } from "react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";
import { FormAlert } from "./form-alert";
import { SubmitButton } from "./submit-button";
import { useSubmit } from "./use-submit";

/**
 * Confirms an admin change. With `reason` set, a reason is required and passed to `action`.
 * Closes itself on success; errors stay inside the dialog.
 */
export function ConfirmDialog<T>({ open, onOpenChange, title, description, reason, confirmLabel, destructive, action, success, onSuccess, children }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  reason?: { label: string; placeholder?: string };
  confirmLabel: string;
  destructive?: boolean;
  action: (reason: string) => Promise<ActionResult<T>>;
  /** Toast text. */
  success?: string;
  onSuccess?: (data: T) => void;
  children?: ReactNode;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [missing, setMissing] = useState(false);
  const { pending, failure, submit, reset } = useSubmit();

  function change(next: boolean) {
    if (pending) return;
    if (!next) { setText(""); setMissing(false); reset(); }
    onOpenChange(next);
  }
  function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (reason && !text.trim()) { setMissing(true); return; }
    submit(() => action(text.trim()), {
      success,
      onSuccess: (data) => { setText(""); onOpenChange(false); onSuccess?.(data); },
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={change}>
      <AlertDialogContent>
        <form onSubmit={confirm} className="flex flex-col gap-5">
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          {children}
          {reason && (
            <Field data-invalid={missing || undefined}>
              <FieldLabel htmlFor={id}>{reason.label}</FieldLabel>
              <Textarea
                id={id} value={text} maxLength={300} placeholder={reason.placeholder} aria-invalid={missing || undefined}
                onChange={(e) => { setText(e.target.value); setMissing(false); }}
              />
              {missing && <FieldError>Sebab wajib diisi.</FieldError>}
            </Field>
          )}
          <FormAlert message={failure?.error} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel>
            <SubmitButton type="submit" pending={pending} variant={destructive ? "destructive" : "default"}>{confirmLabel}</SubmitButton>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
