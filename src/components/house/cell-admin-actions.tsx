"use client";

import { useState } from "react";
import { resetPaymentAction } from "@/app/actions/payments";
import { ConfirmDialog } from "@/components/setara/confirm-dialog";
import { RecordPaymentDialog } from "@/components/setara/record-payment-dialog";
import { STATUS_LABEL } from "@/components/setara/status";
import { Button } from "@/components/ui/button";
import type { IsoDate } from "@/lib/data/types";
import { formatRM } from "@/lib/money";
import type { MatrixBill, MatrixCell, MatrixOccupant } from "./types";

type Target = { kind: "reset"; paymentId: string } | { kind: "record"; obligationId: string };

function targetOf(cell: MatrixCell, canRecord: boolean): Target | null {
  if (cell.payment?.details) return { kind: "reset", paymentId: cell.payment.details.paymentId };
  if (canRecord && !cell.payment && cell.obligationId) return { kind: "record", obligationId: cell.obligationId };
  return null;
}

/** The one correction an admin can make to a cell: reset a payment, or record one. */
export function CellAdminActions({ bill, occupant, cell, today, canRecord }: {
  bill: MatrixBill; occupant: MatrixOccupant; cell: MatrixCell; today: IsoDate; canRecord: boolean;
}) {
  // Fixed when the dialog opens: the cell changes under it as soon as the action succeeds.
  const [target, setTarget] = useState<Target | null>(null);
  const [open, setOpen] = useState(false);
  const available = targetOf(cell, canRecord);
  const { name, isMe } = occupant;

  function start(next: Target) {
    setTarget(next);
    setOpen(true);
  }

  return (
    <>
      {available && (
        <section className="flex flex-col gap-2 border-t pt-4">
          <h3 className="text-xs font-semibold text-muted-foreground">Tindakan admin</h3>
          <Button variant="secondary" className="h-auto min-h-11 py-2 whitespace-normal" onClick={() => start(available)}>
            {available.kind === "reset" ? "Set semula bayaran" : isMe ? "Rekod bahagian anda" : `Rekod bayaran bagi pihak ${name}`}
          </Button>
        </section>
      )}
      {target?.kind === "reset" && (
        <ConfirmDialog
          open={open} onOpenChange={setOpen} destructive
          title="Set semula bayaran?"
          description={`Status ${isMe ? "anda" : name} untuk ${bill.name} akan kembali ke ${STATUS_LABEL[today > bill.dueDate ? "overdue" : "unpaid"]}. Rekod asal disimpan${isMe ? "." : ` dan ${name} akan dimaklumkan dengan sebab ini.`}`}
          reason={{ label: "Sebab", placeholder: "Contoh: Resit bukan untuk bil ini" }}
          confirmLabel="Set semula"
          action={(reason) => resetPaymentAction({ paymentId: target.paymentId, reason })}
          success="Bayaran diset semula"
        />
      )}
      {target?.kind === "record" && (
        <RecordPaymentDialog
          open={open} onOpenChange={setOpen} obligationId={target.obligationId} name={name} ownShare={isMe}
          bill={`${bill.name} · ${formatRM(cell.amountSen ?? 0)}`}
        />
      )}
    </>
  );
}
