import { RotateCcw } from "lucide-react";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { StatusBadge } from "@/components/setara/status";
import { Badge } from "@/components/ui/badge";
import { longDate, mytDate, mytTime, relativeDeadline } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import type { HistoryEntry } from "./history";

const fullTime = (at: string) => `${longDate(mytDate(at))}, ${mytTime(at)}`;

/** Facts about one bill share and its payment, for the detail sheet and the pay page. */
export function EntryDetails({ entry, today }: { entry: HistoryEntry; today: string }) {
  const { state, payment } = entry;
  return (
    <DetailList>
      <DetailRow label="Jumlah">{formatRM(entry.amountSen)}</DetailRow>
      <DetailRow label="Status">
        {state === "reset" ? <Badge variant="outline"><RotateCcw />Diset semula</Badge> : <StatusBadge status={state} late={payment?.late} />}
      </DetailRow>
      <DetailRow label="Tarikh akhir">
        {longDate(entry.dueDate)}{(state === "unpaid" || state === "overdue") && ` · ${relativeDeadline(entry.dueDate, today).toLowerCase()}`}
      </DetailRow>
      {payment && (
        <>
          <DetailRow label={payment.method === "admin_recorded" ? "Direkod" : "Dihantar"}>{fullTime(payment.submittedAt)}</DetailRow>
          <DetailRow label="Oleh">{payment.by}</DetailRow>
          {payment.note && <DetailRow label="Catatan">{payment.note}</DetailRow>}
          {payment.reset && (
            <>
              <DetailRow label="Diset semula">{fullTime(payment.reset.at)}</DetailRow>
              <DetailRow label="Diset oleh">{payment.reset.by}</DetailRow>
              {payment.reset.reason && <DetailRow label="Sebab">{payment.reset.reason}</DetailRow>}
            </>
          )}
        </>
      )}
    </DetailList>
  );
}
