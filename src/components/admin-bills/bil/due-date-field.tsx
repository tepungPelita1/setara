"use client";

import { useId } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Bill, IsoDate } from "@/lib/data/types";
import { longDate } from "@/lib/dates";

/** Null when the date can be saved. The database applies the same rule. */
export function dueDateProblem(bill: Bill, dueDate: string): string | null {
  if (!dueDate) return "Pilih tarikh akhir.";
  if (dueDate < bill.billedOn) return `Tarikh akhir tak boleh sebelum tarikh bil (${longDate(bill.billedOn)}).`;
  return null;
}

export function DueDateField({ bill, value, onChange, today, error }: {
  bill: Bill; value: string; onChange: (value: string) => void; today: IsoDate; error?: string | null;
}) {
  const id = useId();
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>Tarikh akhir</FieldLabel>
      <Input id={id} type="date" value={value} min={bill.billedOn} aria-invalid={error ? true : undefined} onChange={(e) => onChange(e.target.value)} />
      {error ? <FieldError>{error}</FieldError>
        : value && value < today && <FieldDescription>Tarikh ini dah lepas: sesiapa yang belum bayar terus jadi Lewat.</FieldDescription>}
    </Field>
  );
}
