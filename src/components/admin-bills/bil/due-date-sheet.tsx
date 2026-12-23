"use client";

import { useId, useState } from "react";
import { setBillDueDateAction } from "@/app/actions/bills";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { FormAlert } from "@/components/setara/form-alert";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";
import { FieldGroup } from "@/components/ui/field";
import type { Bill, IsoDate } from "@/lib/data/types";
import { monthLabel } from "@/lib/dates";
import { DueDateField, dueDateProblem } from "./due-date-field";

/** Changes only the deadline. Allowed after the amount is locked. */
export function DueDateSheet({ bill, name, today, open, onOpenChange }: {
  bill: Bill; name: string; today: IsoDate; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const { pending, failure, submit, reset } = useSubmit();
  const dueDate = draft ?? bill.dueDate;

  function close() {
    setDraft(null);
    setChecked(false);
    reset();
    onOpenChange(false);
  }
  function save(event: React.FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (dueDateProblem(bill, dueDate)) return;
    submit(() => setBillDueDateAction({ billId: bill.id, dueDate }), { success: "Tarikh akhir disimpan", onSuccess: close });
  }
  return (
    <BottomSheet
      open={open} onOpenChange={(next) => { if (!next && !pending) close(); }}
      title={`Ubah tarikh akhir ${name}`} description={monthLabel(bill.billingMonth)}
      footer={<SubmitButton type="submit" form={id} size="lg" className="w-full" pending={pending} disabled={dueDate === bill.dueDate}>Simpan tarikh akhir</SubmitButton>}
    >
      <form id={id} onSubmit={save} noValidate>
        <FieldGroup className="gap-5">
          <DueDateField bill={bill} value={dueDate} today={today} onChange={setDraft} error={checked ? dueDateProblem(bill, dueDate) : null} />
          <FormAlert message={failure?.error} />
        </FieldGroup>
      </form>
    </BottomSheet>
  );
}
