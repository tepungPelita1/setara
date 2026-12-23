"use client";

import { LateMarker, STATUS_LABEL, StatusCell, StatusIcon, cellLabel } from "@/components/setara/status";
import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CellStatus, IsoDate } from "@/lib/data/types";
import { monthLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { useCellSheet } from "./cell-sheet";
import type { HouseMatrix, MatrixOccupant } from "./types";

const ROW = "border-0 hover:bg-transparent";
const META = "h-auto px-0 text-xs font-semibold text-muted-foreground";

/** Occupants x bills for one month, with its legend. Tapping a cell opens the detail sheet. */
export function PaymentMatrix({ matrix, today }: { matrix: HouseMatrix; today: IsoDate }) {
  const { show, sheet } = useCellSheet(matrix, today);
  return (
    // The table fits its card, so its scroll container must not clip focus rings and late markers.
    <div className="flex flex-col gap-3 **:data-[slot=table-container]:overflow-visible">
      <Table className="table-fixed">
        <TableCaption className="sr-only">Status bayaran setiap penghuni, {monthLabel(matrix.month)}</TableCaption>
        <TableHeader>
          <TableRow className={ROW}>
            <TableHead scope="col" className={cn(META, "w-[38%] pb-1.5")}>Penghuni</TableHead>
            {matrix.bills.map((b) => (
              <TableHead key={b.id} scope="col" className={cn(META, "pb-1.5 text-center")}>{b.shortName}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {matrix.rows.map(({ occupant, cells }) => (
            <TableRow key={occupant.id} className={ROW}>
              <TableHead scope="row" className="h-11 px-0 pr-1.5"><RowName occupant={occupant} /></TableHead>
              {matrix.bills.map((bill, i) => {
                const cell = cells[i];
                return (
                  <TableCell key={bill.id} className="h-11 p-0">
                    {cell ? (
                      <button
                        type="button" aria-haspopup="dialog"
                        aria-label={cellLabel(occupant.name, bill.name, cell.status, cell.payment?.paidLate)}
                        onClick={() => show(bill.id, occupant.id)}
                        className="grid h-11 w-full place-items-center rounded-cell outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <StatusCell status={cell.status} late={cell.payment?.paidLate} className="transition-colors duration-150" />
                      </button>
                    ) : (
                      <span className="sr-only">Tiada bahagian</span>
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
        <TableFooter className="border-0 bg-transparent">
          <TableRow className={ROW}>
            <TableHead scope="row" className={cn(META, "pt-2")}>Sudah bayar</TableHead>
            {matrix.bills.map((b) => (
              <TableCell key={b.id} className={cn(META, "pt-2 pb-0 text-center tabular-nums")}>
                {b.isPending
                  ? <><span aria-hidden="true">—</span><span className="sr-only">{STATUS_LABEL.pending}</span></>
                  : `${b.paidCount}/${b.obligationCount}`}
              </TableCell>
            ))}
          </TableRow>
        </TableFooter>
      </Table>
      <Legend />
      {sheet}
    </div>
  );
}

/** "(anda)" sits beside the name when it fits and drops to a second line when it doesn't. */
function RowName({ occupant }: { occupant: MatrixOccupant }) {
  const suffix = occupant.isMe ? "(anda)" : occupant.isActive ? null : "Tidak aktif";
  return (
    <span className={cn("flex min-w-0 items-center gap-2 text-sm leading-tight", occupant.isMe ? "font-bold" : "font-normal")}>
      <OccupantAvatar occupant={occupant} size="sm" className="data-[size=sm]:size-6" />
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-1">
        <span className="max-w-full truncate" title={occupant.fullName}>{occupant.name}</span>
        {suffix && <span className={cn("text-xs", !occupant.isMe && "text-muted-foreground")}>{suffix}</span>}
      </span>
    </span>
  );
}

const LEGEND: CellStatus[] = ["paid", "unpaid", "overdue", "pending"];

function Legend() {
  return (
    <ul aria-label="Petunjuk" className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
      {LEGEND.map((s) => (
        <li key={s} className="inline-flex items-center gap-1">
          <StatusIcon status={s} className="size-3.5" />{STATUS_LABEL[s]}
        </li>
      ))}
      <li className="inline-flex items-center gap-1"><LateMarker className="ring-0" />Bayar lewat</li>
    </ul>
  );
}
