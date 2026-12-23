import { Suspense } from "react";
import { NoticeInbox } from "@/components/payments/notice-inbox";
import { toNotice } from "@/components/payments/notices";
import { ScreenSkeleton } from "@/components/setara/screen";
import { requireUser } from "@/lib/auth";
import { getRepository } from "@/lib/data";
import { todayMYT } from "@/lib/dates";

export const metadata = { title: "Notifikasi" };

const SHOWN = 50;
/** Also the most ids the mark-as-read action accepts. */
const READ_LIMIT = 500;

export default function NotificationsPage() {
  return <Suspense fallback={<div className="mx-auto w-full max-w-2xl"><ScreenSkeleton cards={1} /></div>}><Content /></Suspense>;
}

async function Content() {
  const me = await requireUser();
  const repo = await getRepository();
  const [all, categories, bills, unpaid] = await Promise.all([
    repo.listNotifications(READ_LIMIT), repo.listCategories(), repo.listBills(),
    repo.listObligations({ occupantId: me.id, unpaidOnly: true }),
  ]);
  const context = { categories, bills, unpaid, isAdmin: me.isAdmin, today: todayMYT() };
  return (
    <NoticeInbox
      notices={all.slice(0, SHOWN).map((n) => toNotice(n, context))}
      unreadIds={all.filter((n) => !n.readAt).map((n) => n.id)}
      hasOlder={all.length > SHOWN}
    />
  );
}
