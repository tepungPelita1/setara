"use client";

import { useId, useState } from "react";
import { setBillStatementAction } from "@/app/actions/bills";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { FileField } from "@/components/setara/file-field";
import { FormAlert } from "@/components/setara/form-alert";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";
import { FieldGroup } from "@/components/ui/field";
import type { Bill } from "@/lib/data/types";
import { monthLabel } from "@/lib/dates";

/** Uploads or replaces the original statement. Allowed after the amount is locked. */
export function StatementSheet({ bill, name, open, onOpenChange }: {
  bill: Bill; name: string; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const id = useId();
  const [file, setFile] = useState<File | null>(null);
  const { pending, failure, submit, reset } = useSubmit();

  function close() {
    setFile(null);
    reset();
    onOpenChange(false);
  }
  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return;
    const form = new FormData();
    form.set("billId", bill.id);
    form.set("statement", file);
    submit(() => setBillStatementAction(form), { success: "Penyata disimpan", onSuccess: close });
  }
  return (
    <BottomSheet
      open={open} onOpenChange={(next) => { if (!next && !pending) close(); }}
      title={`Penyata ${name}`} description={monthLabel(bill.billingMonth)}
      footer={<SubmitButton type="submit" form={id} size="lg" className="w-full" pending={pending} disabled={!file}>Simpan penyata</SubmitButton>}
    >
      <form id={id} onSubmit={save}>
        <FieldGroup className="gap-5">
          <FileField
            bucket="bill-statements" label="Penyata asal" file={file} onChange={setFile} disabled={pending}
            description={bill.statementPath ? "Fail baharu akan menggantikan penyata yang ditunjuk sekarang." : "PDF atau gambar. Semua penghuni boleh lihat."}
          />
          <FormAlert message={failure?.error} />
        </FieldGroup>
      </form>
    </BottomSheet>
  );
}
