import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Bell, ChevronRight } from "lucide-react";
import { MonthEmpty } from "@/components/house/month-empty";
import { collectionTotals } from "@/components/house/month-summary";
import { loadHouseMonth } from "@/components/house/load-house-month";
import { OutstandingCard } from "@/components/house/outstanding-card";
import { PaymentMatrix } from "@/components/house/payment-matrix";
import { RecentActivity } from "@/components/house/recent-activity";
import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { Screen, ScreenSkeleton } from "@/components/setara/screen";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { getRepository, type Occupant } from "@/lib/data";
import { monthLabel, monthStart, todayMYT } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { firstName } from "@/lib/occupants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Utama" };

const RECENT = 5;

export default function UtamaPage() {
  return <Suspense fallback={<ScreenSkeleton cards={3} />}><Utama /></Suspense>;
}

async function Utama() {
  const me = await requireUser();
  const repo = await getRepository();
  const today = todayMYT();
  const month = monthStart(today);
  const [house, unpaid, latest, unread] = await Promise.all([
    loadHouseMonth(repo, me, month),
    repo.listObligations({ occupantId: me.id, unpaidOnly: true }),
    repo.listPayments({ limit: RECENT * 4 }), // spare rows, because reset payments are dropped below
    repo.countUnread(),
  ]);
  const { collected, expected } = collectionTotals(house.bills);

  return (
    <Screen title={`Hai, ${firstName(me.fullName)}`} eyebrow={monthLabel(month)} aside={<HeaderLinks me={me} unread={unread} />}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:grid-rows-[auto_1fr] md:items-start">
        <OutstandingCard unpaid={unpaid} categories={house.categories} matrix={house.matrix} meId={me.id} today={today} />
        <Card className="md:col-start-2 md:row-span-2 md:row-start-1">
          <CardHeader>
            <CardTitle>Rumah · {monthLabel(month).split(" ")[0]}</CardTitle>
            {expected > 0 && <CardDescription className="tabular-nums">{formatRM(collected)} dikutip daripada {formatRM(expected)}</CardDescription>}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {house.bills.length > 0 ? <PaymentMatrix matrix={house.matrix} today={today} /> : <MonthEmpty month={month} />}
            <Link href="/rumah" className={cn(buttonVariants({ variant: "secondary" }), "self-start")}>
              Lihat semua bil<ChevronRight data-icon="inline-end" />
            </Link>
          </CardContent>
        </Card>
        <RecentActivity
          payments={latest.filter((p) => !p.voidedAt).slice(0, RECENT)} occupants={house.occupants} categories={house.categories}
          className="md:col-start-1 md:row-start-2"
        />
      </div>
    </Screen>
  );
}

function HeaderLinks({ me, unread }: { me: Occupant; unread: number }) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Link
        href="/notifikasi" className={buttonVariants({ variant: "ghost", size: "icon" })}
        aria-label={unread > 0 ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi"}
      >
        <Bell />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-xs leading-none font-bold text-primary-foreground tabular-nums" aria-hidden="true">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Link>
      <Link href="/profil" aria-label="Profil" className="grid size-11 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <OccupantAvatar occupant={me} />
      </Link>
    </div>
  );
}
