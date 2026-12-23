import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CellStatus } from "@/lib/data/types";
import { cn } from "@/lib/utils";

export const STATUS_LABEL: Record<CellStatus, string> = {
  paid: "Dibayar",
  unpaid: "Belum Bayar",
  overdue: "Lewat",
  pending: "Menunggu jumlah",
};

const ICON_COLOR: Record<CellStatus, string> = {
  paid: "text-status-paid",
  unpaid: "text-status-unpaid",
  overdue: "text-status-overdue",
  pending: "text-status-pending",
};
const CELL_BG: Record<CellStatus, string> = {
  paid: "bg-status-paid-bg",
  unpaid: "bg-status-unpaid-bg",
  overdue: "bg-status-overdue-bg",
  pending: "bg-status-pending-bg",
};

/** Decorative: always sits next to text or inside something with an aria-label. */
export function StatusIcon({ status, className }: { status: CellStatus; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={cn("size-5 shrink-0", ICON_COLOR[status], className)} aria-hidden="true">
      {status === "paid" && (
        <>
          <circle cx="10" cy="10" r="9" fill="currentColor" />
          <path d="M6 10.4l2.6 2.6L14.2 7.4" fill="none" stroke="var(--status-icon-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {status === "unpaid" && <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />}
      {status === "overdue" && (
        <>
          <path d="M10 1.8L19 17.6H1z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M10 7.2v4.6" stroke="var(--status-icon-ink)" strokeWidth="2" strokeLinecap="round" />
          <circle cx="10" cy="14.6" r="1.15" fill="var(--status-icon-ink)" />
        </>
      )}
      {status === "pending" && (
        <>
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.6 2.4" />
          <circle cx="6.6" cy="10" r="1.2" fill="currentColor" />
          <circle cx="10" cy="10" r="1.2" fill="currentColor" />
          <circle cx="13.4" cy="10" r="1.2" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

/** Icon + text on its tint. `late` marks a payment sent after the deadline. */
export function StatusBadge({ status, late }: { status: CellStatus; late?: boolean }) {
  return (
    <Badge variant={status}>
      <StatusIcon status={status} />
      {STATUS_LABEL[status]}
      {late && <span className="font-normal">· lewat</span>}
    </Badge>
  );
}

/** Clock badge for a paid-late cell. Position it inside a `relative` parent. */
export function LateMarker({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-3.5 place-items-center rounded-full bg-late-marker text-card ring-2 ring-card", className)} aria-hidden="true">
      <Clock className="size-2.5" strokeWidth={3} />
    </span>
  );
}

/**
 * 38×34 matrix cell. It is only the visual: put it inside the button or link that opens the
 * detail, and give that element the label from `cellLabel`.
 */
export function StatusCell({ status, late, className }: { status: CellStatus; late?: boolean; className?: string }) {
  return (
    <span className={cn("relative inline-grid h-[34px] w-[38px] place-items-center rounded-cell", CELL_BG[status], className)}>
      <StatusIcon status={status} className="size-[18px]" />
      {late && <LateMarker className="absolute -top-1 -right-1" />}
    </span>
  );
}

/** "Abu, Air: Lewat" */
export function cellLabel(name: string, category: string, status: CellStatus, late?: boolean): string {
  return `${name}, ${category}: ${STATUS_LABEL[status]}${late ? " (lewat)" : ""}`;
}
