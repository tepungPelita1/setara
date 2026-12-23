"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { ReceiptView } from "@/components/setara/receipt-view";
import { StatusBadge } from "@/components/setara/status";
import { useSheet } from "@/components/setara/use-sheet";
import { buttonVariants } from "@/components/ui/button";
import type { IsoDate } from "@/lib/data/types";
import { dueText, longDate, monthLabel, mytDate, mytTime } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { cn } from "@/lib/utils";
import { CellAdminActions } from "./cell-admin-actions";
import type { HouseMatrix, MatrixBill, MatrixCell, MatrixOccupant, MatrixPayment } from "./types";

type Selection = { billId: string; occupantId: string };
type Share = { bill: MatrixBill; occupant: MatrixOccupant; cell: MatrixCell };
type Viewer = HouseMatrix["viewer"];

/**
 * Detail sheet for one occupant's share of one bill. Render `sheet` once and open it with
 * `show`. The content is read from `matrix` on every render, so it follows each refresh.
 */
export function useCellSheet(matrix: HouseMatrix, today: IsoDate) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [open, setOpen] = useSheet();

  const billIndex = matrix.bills.findIndex((b) => b.id === selection?.billId);
  const row = matrix.rows.find((r) => r.occupant.id === selection?.occupantId);
  const cell = row?.cells[billIndex];
  const share = row && cell ? { bill: matrix.bills[billIndex], occupant: row.occupant, cell } : null;

  function show(billId: string, occupantId: string) {
    setSelection({ billId, occupantId });
    setOpen(true);
  }

  // Mounted even with nothing selected: a drawer that mounts open skips its entry animation.
  const sheet = (
    <BottomSheet
      open={open && share !== null} onOpenChange={setOpen}
      title={share ? `${share.occupant.name}${share.occupant.isMe ? " (anda)" : ""} · ${share.bill.name}` : ""}
      description={monthLabel(matrix.month)}
      footer={share && canPay(share, matrix.viewer) && (
        <Link href={`/bayar/${share.cell.obligationId}`} onNavigate={() => setOpen(false)} className={cn(buttonVariants({ size: "lg" }), "w-full tabular-nums")}>
          Bayar {share.bill.name} · {formatRM(share.cell.amountSen ?? 0)}
        </Link>
      )}
    >
      {share && <ShareDetail share={share} viewer={matrix.viewer} today={today} />}
    </BottomSheet>
  );
  return { show, sheet };
}

const isUnpaid = (cell: MatrixCell) => cell.status === "unpaid" || cell.status === "overdue";
/** The house head can't transfer to themself, so their own share is recorded instead of paid. */
const recordsOwnShare = (occupant: MatrixOccupant, viewer: Viewer) => occupant.isMe && viewer.isAdmin && viewer.isRecipient;
const canPay = ({ occupant, cell }: Share, viewer: Viewer) => occupant.isMe && isUnpaid(cell) && !recordsOwnShare(occupant, viewer);

function ShareDetail({ share: { bill, occupant, cell }, viewer, today }: { share: Share; viewer: Viewer; today: IsoDate }) {
  const { payment } = cell;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <OccupantAvatar occupant={occupant} />
        <div className="min-w-0 flex-1">
          <p className="type-title tabular-nums">{cell.amountSen === null ? "—" : formatRM(cell.amountSen)}</p>
          <p className="truncate text-xs text-muted-foreground">{occupant.fullName}{!occupant.isActive && " · tidak aktif"}</p>
        </div>
        <StatusBadge status={cell.status} late={payment?.paidLate} />
      </div>

      <DetailList>
        <DetailRow label="Tarikh akhir">{isUnpaid(cell) ? dueText(bill.dueDate, today) : longDate(bill.dueDate)}</DetailRow>
        {cell.status === "pending" && <DetailRow label="Jumlah">Admin belum isi jumlah bil ini</DetailRow>}
        {payment && <PaymentRows payment={payment} />}
      </DetailList>

      {payment && (payment.details ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Resit</h3>
          <ReceiptView paymentId={payment.details.paymentId} />
        </section>
      ) : (
        <p className="flex items-center gap-2 rounded-item bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Lock className="size-4 shrink-0" aria-hidden="true" />
          Resit hanya boleh dilihat oleh {occupant.name} dan admin.
        </p>
      ))}

      {viewer.isAdmin && (
        <CellAdminActions bill={bill} occupant={occupant} cell={cell} today={today} canRecord={!occupant.isMe || recordsOwnShare(occupant, viewer)} />
      )}
    </div>
  );
}

function PaymentRows({ payment }: { payment: MatrixPayment }) {
  const byAdmin = payment.recordedBy ? `Direkod admin (${payment.recordedBy})` : "Direkod admin";
  return (
    <>
      <DetailRow label="Dihantar">{longDate(mytDate(payment.submittedAt))}, {mytTime(payment.submittedAt)}</DetailRow>
      {payment.paidLate && <DetailRow label="Catatan">Dibayar selepas tarikh akhir</DetailRow>}
      <DetailRow label="Cara">{payment.method === "admin_recorded" ? byAdmin : "Dihantar sendiri"}</DetailRow>
      {payment.details?.note && <DetailRow label="Nota admin">{payment.details.note}</DetailRow>}
    </>
  );
}
