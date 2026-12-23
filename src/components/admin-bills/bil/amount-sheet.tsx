"use client";

import { useId, useState } from "react";
import { setBillAmountAction } from "@/app/actions/bills";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { FileField } from "@/components/setara/file-field";
import { FormAlert } from "@/components/setara/form-alert";
import { MoneyInput } from "@/components/setara/money-input";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import type { Bill, IsoDate } from "@/lib/data/types";
import { monthLabel } from "@/lib/dates";
import { allocateShare, formatRM, parseRM, senToInput } from "@/lib/money";
import { DueDateField, dueDateProblem } from "./due-date-field";

/** Only what the admin has changed; everything else shows the bill as it is now. */
type Draft = { amount?: string; dueDate?: string; statement?: File | null };

/** Enter or change a bill's amount, with the share per person worked out before saving. */
export function AmountSheet({ bill, name, activeCount, today, open, onOpenChange }: {
  bill: Bill; name: string; activeCount: number; today: IsoDate; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<Draft>({});
  const [checked, setChecked] = useState(false);
  const { pending, failure, submit, reset } = useSubmit();

  const amount = draft.amount ?? (bill.totalSen === null ? "" : senToInput(bill.totalSen));
  const dueDate = draft.dueDate ?? bill.dueDate;
  const statement = draft.statement ?? null;
  const totalSen = parseRM(amount);
  const amountError = checked && totalSen === null ? "Masukkan jumlah yang sah, contoh 240.05." : failure?.fieldErrors.amount;
  const dueError = checked ? dueDateProblem(bill, dueDate) ?? failure?.fieldErrors.dueDate : null;

  function close() {
    setDraft({});
    setChecked(false);
    reset();
    onOpenChange(false);
  }
  function save(event: React.FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (totalSen === null || dueDateProblem(bill, dueDate)) return;
    const form = new FormData();
    form.set("billId", bill.id);
    form.set("amount", amount);
    form.set("dueDate", dueDate);
    if (statement) form.set("statement", statement);
    submit(() => setBillAmountAction(form), { success: "Jumlah bil disimpan", onSuccess: close });
  }

  return (
    <BottomSheet
      open={open} onOpenChange={(next) => { if (!next && !pending) close(); }}
      title={`${bill.isPending ? "Isi" : "Ubah"} jumlah ${name}`} description={monthLabel(bill.billingMonth)}
      footer={<SubmitButton type="submit" form={id} size="lg" className="w-full" pending={pending}>Simpan & maklumkan penghuni</SubmitButton>}
    >
      <form id={id} onSubmit={save} noValidate>
        <FieldGroup className="gap-5">
          <Field data-invalid={amountError ? true : undefined}>
            <FieldLabel htmlFor={`${id}-amount`}>Jumlah bil</FieldLabel>
            <MoneyInput
              id={`${id}-amount`} value={amount} aria-invalid={amountError ? true : undefined}
              onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
            />
            {amountError && <FieldError>{amountError}</FieldError>}
          </Field>
          <SharePreview totalSen={totalSen} occupants={activeCount} />
          <DueDateField bill={bill} value={dueDate} today={today} error={dueError} onChange={(value) => setDraft({ ...draft, dueDate: value })} />
          <FileField
            bucket="bill-statements" label="Penyata asal (pilihan)" file={statement} disabled={pending} error={failure?.fieldErrors.statement}
            description={bill.statementPath ? "Penyata sekarang kekal kalau tiada fail baharu dipilih." : "PDF atau gambar. Semua penghuni boleh lihat."}
            onChange={(file) => setDraft({ ...draft, statement: file })}
          />
          <FormAlert message={failure && Object.keys(failure.fieldErrors).length === 0 ? failure.error : null} />
          <p className="text-xs text-muted-foreground">Jumlah boleh diubah sehingga bayaran pertama dihantar. Selepas itu ia dikunci.</p>
        </FieldGroup>
      </form>
    </BottomSheet>
  );
}

function SharePreview({ totalSen, occupants }: { totalSen: number | null; occupants: number }) {
  const share = totalSen === null ? null : allocateShare(totalSen, occupants);
  return (
    <div role="status" className="rounded-item bg-muted/60 px-4 py-3 text-sm">
      {totalSen === null || share === null ? (
        <p className="text-muted-foreground">Bahagian seorang dikira bila jumlah diisi.</p>
      ) : (
        <>
          <p><b className="tabular-nums">{formatRM(share)}</b> seorang × {occupants} penghuni</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            Dibundarkan ke atas ke 10 sen. Lebihan {formatRM(share * occupants - totalSen)} masuk akaun rumah.
          </p>
        </>
      )}
    </div>
  );
}
