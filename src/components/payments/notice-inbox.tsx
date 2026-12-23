"use client";

import Link from "next/link";
import { CalendarClock, FileText, PencilLine, RotateCcw, Send, TriangleAlert, UserCheck, type LucideIcon } from "lucide-react";
import { markNotificationsReadAction } from "@/app/actions/payments";
import { FormAlert } from "@/components/setara/form-alert";
import { Screen } from "@/components/setara/screen";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { NotificationKind } from "@/lib/data/types";
import { cn } from "@/lib/utils";
import type { Notice } from "./notices";

const ICON: Record<NotificationKind, LucideIcon> = {
  new_bill: FileText,
  bill_needs_amount: PencilLine,
  deadline_soon: CalendarClock,
  overdue: TriangleAlert,
  payment_submitted: Send,
  payment_reset: RotateCcw,
  payment_recorded: UserCheck,
};

/** `unreadIds` covers every unread notification, including ones older than the list shows. */
export function NoticeInbox({ notices, unreadIds, hasOlder }: { notices: Notice[]; unreadIds: string[]; hasOlder: boolean }) {
  const { pending, failure, submit } = useSubmit();
  const markAll = () => submit(() => markNotificationsReadAction(unreadIds), { success: "Semua ditanda dibaca" });

  return (
    <Screen
      title="Notifikasi" className="mx-auto w-full max-w-2xl"
      eyebrow={notices.length === 0 ? undefined : unreadIds.length > 0 ? `${unreadIds.length} belum dibaca` : "Semua dah dibaca"}
      aside={unreadIds.length > 0 && <SubmitButton variant="outline" pending={pending} onClick={markAll}>Tandai semua dibaca</SubmitButton>}
    >
      <FormAlert message={failure?.error} />
      {notices.length === 0 ? (
        <Card>
          <CardContent>
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Tiada notifikasi</EmptyTitle>
                <EmptyDescription>Bil baharu, peringatan tarikh akhir dan status bayaran anda akan muncul di sini.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          </CardContent>
        </Card>
      ) : (
        <Card className="py-2">
          <ul className="flex flex-col gap-0.5 px-2">
            {notices.map((n) => <li key={n.id}><NoticeRow notice={n} /></li>)}
          </ul>
        </Card>
      )}
      {hasOlder && <p className="text-center text-xs text-muted-foreground">Menunjukkan {notices.length} notifikasi terkini.</p>}
    </Screen>
  );
}

function NoticeRow({ notice: { id, kind, text, href, when, unread } }: { notice: Notice }) {
  const Icon = ICON[kind];
  // Opening a notification reads it. If this fails it simply stays unread.
  const markRead = () => { if (unread) markNotificationsReadAction([id]).catch(() => {}); };
  return (
    <Link
      href={href} onClick={markRead}
      className={cn("flex gap-3 rounded-item px-3 py-3 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring", unread ? "bg-primary-soft" : "hover:bg-accent")}
    >
      <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm break-words", unread && "font-semibold")}>{text}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
          {unread && <><span className="size-2 rounded-full bg-primary" aria-hidden="true" /><span className="font-semibold text-foreground">Baru</span></>}
          {when}
        </span>
      </span>
    </Link>
  );
}
