"use client";

import { useId, useState } from "react";
import { updateCategoryAction } from "@/app/actions/bills";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { FormAlert } from "@/components/setara/form-alert";
import { MoneyInput } from "@/components/setara/money-input";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { BillingMonth, Category } from "@/lib/data/types";
import { billDates, longDate, monthLabel } from "@/lib/dates";
import { parseRM, senToInput } from "@/lib/money";

type Draft = { billingDay?: string; dueDay?: string; amount?: string };

const parseDay = (text: string) => (/^\d{1,2}$/.test(text) && Number(text) >= 1 && Number(text) <= 31 ? Number(text) : null);
const DAY_ERROR = "Isi hari 1 hingga 31.";

/** Billing day, due day and fixed amount of one category, with the dates of the next bill. */
export function CategorySheet({ category, nextMonth, open, onOpenChange }: {
  category: Category; nextMonth: BillingMonth; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<Draft>({});
  const [checked, setChecked] = useState(false);
  const { pending, failure, submit, reset } = useSubmit();

  const fixed = category.kind === "fixed";
  const billingText = draft.billingDay ?? String(category.billingDay);
  const dueText = draft.dueDay ?? String(category.dueDay);
  const amount = draft.amount ?? (category.defaultAmountSen === null ? "" : senToInput(category.defaultAmountSen));
  const billingDay = parseDay(billingText);
  const dueDay = parseDay(dueText);
  const amountOk = !fixed || parseRM(amount) !== null;
  const next = billingDay && dueDay ? billDates(billingDay, dueDay, nextMonth) : null;

  function close() {
    setDraft({});
    setChecked(false);
    reset();
    onOpenChange(false);
  }
  function save(event: React.FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (!billingDay || !dueDay || !amountOk) return;
    submit(() => updateCategoryAction({ code: category.code, billingDay, dueDay, amount: fixed ? amount : null }), {
      success: "Tetapan disimpan", onSuccess: close,
    });
  }

  return (
    <BottomSheet
      open={open} onOpenChange={(value) => { if (!value && !pending) close(); }}
      title={`Tetapan ${category.name}`}
      description={fixed ? "Bil tetap, dicipta automatik dengan jumlah ini." : "Bil berubah, admin isi jumlah setiap bulan."}
      footer={<SubmitButton type="submit" form={id} size="lg" className="w-full" pending={pending}>Simpan tetapan</SubmitButton>}
    >
      <form id={id} onSubmit={save} noValidate>
        <FieldGroup className="gap-5">
          <div className="grid grid-cols-2 items-start gap-3">
            <DayField id={`${id}-billing`} label="Hari bil" value={billingText} invalid={checked && !billingDay} onChange={(billingDay) => setDraft({ ...draft, billingDay })} />
            <DayField id={`${id}-due`} label="Hari tarikh akhir" value={dueText} invalid={checked && !dueDay} onChange={(dueDay) => setDraft({ ...draft, dueDay })} />
          </div>
          {fixed && (
            <Field data-invalid={(checked && !amountOk) || undefined}>
              <FieldLabel htmlFor={`${id}-amount`}>Jumlah bulanan</FieldLabel>
              <MoneyInput
                id={`${id}-amount`} value={amount} aria-invalid={(checked && !amountOk) || undefined}
                onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
              />
              {checked && !amountOk && <FieldError>Masukkan jumlah yang sah, contoh 1200.00.</FieldError>}
            </Field>
          )}
          <div role="status" className="rounded-item bg-muted/60 px-4 py-3 text-sm">
            <p className="font-semibold">Bil seterusnya: {monthLabel(nextMonth)}</p>
            <p className="text-muted-foreground tabular-nums">
              {next ? `Dicipta ${longDate(next.billedOn)} · tarikh akhir ${longDate(next.dueDate)}` : "Isi kedua-dua hari untuk lihat tarikh."}
            </p>
          </div>
          <FormAlert message={failure?.error} />
          <p className="text-xs text-muted-foreground">
            Hanya kena pada bil yang dicipta selepas ini. Untuk hari 29 hingga 31, bulan yang lebih pendek guna hari terakhirnya.
          </p>
        </FieldGroup>
      </form>
    </BottomSheet>
  );
}

function DayField({ id, label, value, invalid, onChange }: {
  id: string; label: string; value: string; invalid: boolean; onChange: (value: string) => void;
}) {
  return (
    <Field data-invalid={invalid || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id} inputMode="numeric" autoComplete="off" maxLength={2} className="tabular-nums" value={value}
        aria-invalid={invalid || undefined} onChange={(e) => onChange(e.target.value.trim())}
      />
      {invalid && <FieldError>{DAY_ERROR}</FieldError>}
    </Field>
  );
}
