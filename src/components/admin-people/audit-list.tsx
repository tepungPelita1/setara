import { ArrowRight } from "lucide-react";
import type { AuditEntry } from "@/lib/data/types";
import { longDate, mytDate, mytTime } from "@/lib/dates";
import type { AuditChange, AuditText } from "./audit-text";

/** Read-only audit entries, grouped by day. */
export function AuditList({ entries, describe }: { entries: AuditEntry[]; describe: (entry: AuditEntry) => AuditText }) {
  const days: { date: string; entries: AuditEntry[] }[] = [];
  for (const entry of entries) {
    const date = mytDate(entry.at);
    const last = days.at(-1);
    if (last?.date === date) last.entries.push(entry);
    else days.push({ date, entries: [entry] });
  }
  return (
    <div className="flex flex-col gap-5">
      {days.map((day) => (
        <section key={day.date} aria-labelledby={`log-${day.date}`} className="flex flex-col gap-1">
          <h3 id={`log-${day.date}`} className="text-xs font-medium text-muted-foreground tabular-nums">{longDate(day.date)}</h3>
          <ol className="flex flex-col divide-y divide-border">
            {day.entries.map((entry) => <Entry key={entry.id} at={entry.at} text={describe(entry)} />)}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Entry({ at, text }: { at: string; text: AuditText }) {
  return (
    <li className="flex flex-col gap-1 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 text-sm font-semibold break-words">{text.title}</p>
        <time dateTime={at} className="shrink-0 text-xs text-muted-foreground tabular-nums">{mytTime(at)}</time>
      </div>
      {text.subject && <p className="text-sm break-words tabular-nums">{text.subject}</p>}
      {text.changes.length > 0 && (
        <dl className="flex flex-col gap-0.5 text-sm">{text.changes.map((c) => <Change key={c.label} change={c} />)}</dl>
      )}
      {text.reason && <p className="text-sm break-words">Sebab: “{text.reason}”</p>}
      <p className="text-xs text-muted-foreground">oleh {text.actor}</p>
    </li>
  );
}

function Change({ change: { label, from, to } }: { change: AuditChange }) {
  return (
    <div className="flex flex-wrap gap-x-1.5">
      <dt className="text-muted-foreground">{label}:</dt>
      <dd className="flex min-w-0 flex-wrap items-center gap-x-1.5 tabular-nums">
        {from !== null && (
          <>
            <span className="min-w-0 break-words text-muted-foreground">{from}</span>
            <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">kepada</span>
          </>
        )}
        <span className="min-w-0 font-medium break-words">{to}</span>
      </dd>
    </div>
  );
}
