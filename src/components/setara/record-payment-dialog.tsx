"use client";

import { useState } from "react";
import { recordPaymentAction } from "@/app/actions/payments";
import { ConfirmDialog } from "./confirm-dialog";
import { FileField } from "./file-field";

/**
 * Admin records a payment: cash, someone who can't submit, or the house head's own share.
 * A reason is required, a receipt is optional (PRD 9.4).
 */
export function RecordPaymentDialog({ open, onOpenChange, obligationId, bill, name, ownShare }: {
  open: boolean; onOpenChange: (open: boolean) => void; obligationId: string;
  /** What is being recorded, e.g. "Air Nov 2026 · RM10.30". */
  bill: string; name: string;
  /** The house head recording their own share: nothing is transferred. */
  ownShare: boolean;
}) {
  const [receipt, setReceipt] = useState<File | null>(null);
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => { if (!next) setReceipt(null); onOpenChange(next); }}
      title={ownShare ? "Rekod bahagian anda?" : `Rekod bayaran ${name}?`}
      description={ownShare
        ? `${bill}. Anda penerima bayaran, jadi tiada pindahan diperlukan. Tindakan ini masuk log audit.`
        : `${bill}. ${name} akan dimaklumkan dengan sebab ini, dan tindakan ini masuk log audit.`}
      reason={{ label: "Sebab", placeholder: ownShare ? "Contoh: Bahagian sendiri sebagai ketua rumah" : "Contoh: Bayar tunai kepada saya" }}
      confirmLabel="Rekod bayaran"
      success="Bayaran direkod"
      action={(note) => {
        const form = new FormData();
        form.set("obligationId", obligationId);
        form.set("note", note);
        if (receipt) form.set("receipt", receipt);
        return recordPaymentAction(form);
      }}
    >
      {!ownShare && <FileField bucket="receipts" label="Resit (pilihan)" file={receipt} onChange={setReceipt} />}
    </ConfirmDialog>
  );
}
