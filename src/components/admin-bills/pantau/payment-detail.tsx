"use client";

import { resetPaymentAction } from "@/app/actions/payments";
import { ConfirmDialog } from "@/components/setara/confirm-dialog";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { ReceiptView } from "@/components/setara/receipt-view";
import { useSheet } from "@/components/setara/use-sheet";
import { Button } from "@/components/ui/button";
import type { IsoDate } from "@/lib/data/types";
import { monthShort, shortDateTime } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import type { PaymentRow } from "./rows";

/** Receipt, facts and "Set semula bayaran" for one payment. Used in the drawer and in the laptop panel. */
export function PaymentDetail({ row, today, onReset }: { row: PaymentRow; today: IsoDate; onReset?: () => void }) {
  const [confirming, setConfirming] = useSheet();
  const { payment, person, submittedByName, voidedByName } = row;
  const bill = `${row.category} ${monthShort(payment.billingMonth)}`;
  const { note, voidReason } = payment.details ?? {};
  return (
    <div className="flex flex-col gap-4">
      {payment.voidedAt && (
        <p className="rounded-item bg-muted px-4 py-3 text-sm break-words">
          Bayaran ini dah diset semula oleh {voidedByName} ({shortDateTime(payment.voidedAt)}){voidReason && `: “${voidReason}”`}
        </p>
      )}
      <ReceiptView paymentId={payment.id} />
      <DetailList>
        <DetailRow label="Penghuni">{person.fullName}</DetailRow>
        <DetailRow label="Bil">{bill}</DetailRow>
        <DetailRow label="Jumlah">{formatRM(payment.amountSen)}</DetailRow>
        <DetailRow label={payment.method === "admin_recorded" ? "Direkod" : "Dihantar"}>
          {shortDateTime(payment.submittedAt)}{payment.paidLate && " · lewat"}
        </DetailRow>
        {payment.method === "admin_recorded" && <DetailRow label="Oleh">Admin ({submittedByName})</DetailRow>}
        {note && <DetailRow label="Sebab">{note}</DetailRow>}
      </DetailList>
      {!payment.voidedAt && (
        <>
          <Button variant="outline" onClick={() => setConfirming(true)}>Set semula bayaran</Button>
          <p className="text-xs text-muted-foreground">
            Setara tak semak dengan bank. Kalau resit salah atau duit tak masuk, set semula supaya {person.shortName} boleh hantar lagi.
          </p>
        </>
      )}
      <ConfirmDialog
        open={confirming} onOpenChange={setConfirming}
        title="Set semula bayaran?"
        description={`Status ${person.shortName} untuk ${bill} akan kembali ke ${today > payment.dueDate ? "Lewat" : "Belum Bayar"}. Rekod asal disimpan dan ${person.shortName} akan dimaklumkan dengan sebab ini.`}
        reason={{ label: "Sebab", placeholder: "Contoh: Resit untuk bulan lepas" }}
        confirmLabel="Set semula" destructive success="Bayaran diset semula"
        action={(reason) => resetPaymentAction({ paymentId: payment.id, reason })}
        onSuccess={onReset}
      />
    </div>
  );
}
